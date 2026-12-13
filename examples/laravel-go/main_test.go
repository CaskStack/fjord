package main

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSubject(t *testing.T) {
	app, err := application()
	if err != nil {
		t.Fatal(err)
	}
	defer app.Close()
	first := httptest.NewRecorder()
	app.ServeHTTP(first, httptest.NewRequest("GET", "/", nil))
	if first.Code != 200 || !strings.Contains(first.Body.String(), "/dist/app.js") {
		t.Fatalf("initial page: %d %s", first.Code, first.Body)
	}

	for url, expected := range map[string]string{
		"/": "idle", "/?subject=+": "error", "/?subject=Fjord": "success",
		"/?subject=" + strings.Repeat("a", 61): "error",
	} {
		req := httptest.NewRequest("GET", url, nil)
		req.Header.Set("X-Inertia", "true")
		req.Header.Set("Accept", "text/html, application/xhtml+xml")
		response := httptest.NewRecorder()
		app.ServeHTTP(response, req)
		var page struct {
			Component string
			Props     struct{ State string }
		}
		if err := json.Unmarshal(response.Body.Bytes(), &page); err != nil || response.Code != 200 || page.Component != "Subject" || page.Props.State != expected {
			t.Errorf("visit %s: %d %s", url, response.Code, response.Body)
		}
	}
}
