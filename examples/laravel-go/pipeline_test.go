package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

func (v visitor) move(t *testing.T, body string) {
	t.Helper()
	req, _ := http.NewRequest("POST", v.origin.String()+"/pipeline", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Inertia", "true")
	req.Header.Set("Accept", "text/html, application/xhtml+xml")
	req.Header.Set("X-XSRF-TOKEN", v.csrf())
	res, err := v.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if res.StatusCode != 302 || res.Header.Get("Location") != "/pipeline" {
		t.Fatalf("unexpected response %d %s", res.StatusCode, res.Header.Get("Location"))
	}
}

func (v visitor) expectStage(t *testing.T, stage, version int, invalid bool) {
	t.Helper()
	req, _ := http.NewRequest("GET", v.origin.String()+"/pipeline", nil)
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
			Stage   int
			Version int
			Stages  []string
			Errors  map[string]string
		}
	}
	if err := json.NewDecoder(res.Body).Decode(&page); err != nil {
		t.Fatal(err)
	}
	p := page.Props
	if res.StatusCode != 200 || page.Component != "Pipeline" || len(p.Stages) != 3 ||
		p.Stage != stage || p.Version != version || (p.Errors["stage"] != "") != invalid {
		t.Fatalf("unexpected campaign page %+v", page)
	}
}

func TestPipelineMoves(t *testing.T) {
	origin := startDemo(t)
	v, other := visit(t, origin), visit(t, origin)
	v.expectStage(t, 0, 0, false)
	v.move(t, `{"stage":"Review","version":0}`)
	v.expectStage(t, 0, 0, true)
	v.move(t, `{"stage":"Writing"}`)
	v.expectStage(t, 0, 0, true)
	v.move(t, `{"stage":"Writing","version":0}`)
	v.expectStage(t, 1, 1, false)
	v.move(t, `{"stage":"Brief","version":0}`)
	v.expectStage(t, 1, 1, true)
	v.move(t, `{"stage":"Review","version":1}`)
	v.expectStage(t, 2, 2, false)
	v.move(t, `{"stage":"Writing","version":2}`)
	v.expectStage(t, 1, 3, false)
	other.expectStage(t, 0, 0, false)
	v.expect(t, "", 0, "")
}
