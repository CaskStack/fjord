package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

type visitor struct {
	client *http.Client
	origin *url.URL
}

func startDemo(t *testing.T) string {
	t.Helper()
	app, err := application()
	if err != nil {
		t.Fatal(err)
	}
	server := httptest.NewServer(app)
	t.Cleanup(func() { server.Close(); app.Close() })
	return server.URL
}

func visit(t *testing.T, origin string) visitor {
	t.Helper()
	jar, _ := cookiejar.New(nil)
	base, _ := url.Parse(origin)
	v := visitor{&http.Client{Jar: jar, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}, base}
	response, err := v.client.Get(origin + "/")
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	if err != nil || response.StatusCode != 200 || !strings.Contains(string(body), "/dist/app.js") || v.csrf() == "" {
		t.Fatalf("initial page and CSRF cookie: %d %s", response.StatusCode, body)
	}
	return v
}

func (v visitor) csrf() string {
	for _, c := range v.client.Jar.Cookies(v.origin) {
		if c.Name == "XSRF-TOKEN" {
			token, _ := url.PathUnescape(c.Value)
			return token
		}
	}
	return ""
}

func (v visitor) post(t *testing.T, data, token string, expected int) {
	t.Helper()
	req, err := http.NewRequest("POST", v.origin.String()+"/draft", strings.NewReader(data))
	if err != nil {
		t.Error(err)
		return
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Inertia", "true")
	req.Header.Set("Accept", "text/html, application/xhtml+xml")
	req.Header.Set("X-XSRF-TOKEN", token)
	res, err := v.client.Do(req)
	if err != nil {
		t.Error(err)
		return
	}
	defer res.Body.Close()
	if res.StatusCode != expected || expected == 302 && res.Header.Get("Location") != "/" {
		body, _ := io.ReadAll(res.Body)
		t.Errorf("POST returned %d location %q: %s", res.StatusCode, res.Header.Get("Location"), body)
	}
}

func (v visitor) expect(t *testing.T, subject string, revision int, problem string) {
	t.Helper()
	req, _ := http.NewRequest("GET", v.origin.String()+"/", nil)
	req.Header.Set("X-Inertia", "true")
	req.Header.Set("Accept", "text/html, application/xhtml+xml")
	res, err := v.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var page struct {
		Component string
		Props     struct {
			SavedSubject string
			Revision     int
			Errors       map[string]string
		}
	}
	if err := json.NewDecoder(res.Body).Decode(&page); err != nil {
		t.Fatal(err)
	}
	props := page.Props
	if res.StatusCode != 200 || page.Component != "Subject" || props.SavedSubject != subject || props.Revision != revision || props.Errors == nil || props.Errors["subject"] != problem {
		t.Fatalf("unexpected page %d %+v", res.StatusCode, page)
	}
}

func TestDraft(t *testing.T) {
	origin := startDemo(t)
	v, other := visit(t, origin), visit(t, origin)
	v.expect(t, "", 0, "")
	const save = `{"subject":"  Fjord  ","revision":0}`
	v.post(t, save, "", 403)
	v.post(t, save, other.csrf(), 403)
	v.expect(t, "", 0, "")
	v.post(t, save, v.csrf(), 302)
	v.expect(t, "Fjord", 1, "")
	other.expect(t, "", 0, "")
	v.post(t, `{"subject":"   ","revision":1}`, v.csrf(), 302)
	v.expect(t, "Fjord", 1, "Enter a subject line.")
	v.expect(t, "Fjord", 1, "")
	v.post(t, save, v.csrf(), 302)
	v.expect(t, "Fjord", 1, "This draft has changed. Review the latest version and try again.")
	v.post(t, `{"subject":"new"}`, v.csrf(), 302)
	v.expect(t, "Fjord", 1, "This draft has changed. Review the latest version and try again.")
	subject := strings.Repeat("🌊", 60)
	v.post(t, fmt.Sprintf(`{"subject":"%s!","revision":1}`, subject), v.csrf(), 302)
	v.expect(t, "Fjord", 1, "Shorten the subject to 60 characters or fewer.")
	v.post(t, fmt.Sprintf(`{"subject":"%s","revision":1}`, subject), v.csrf(), 302)
	v.expect(t, subject, 2, "")
}

func TestConcurrentSave(t *testing.T) {
	v := visit(t, startDemo(t))
	token := v.csrf()
	done := make(chan struct{}, 2)
	for range 2 {
		go func() {
			defer func() { done <- struct{}{} }()
			v.post(t, `{"subject":"Fjord","revision":0}`, token, 302)
		}()
	}
	<-done
	<-done
	v.expect(t, "Fjord", 1, "This draft has changed. Review the latest version and try again.")
}
