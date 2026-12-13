package main

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestServerRenderedControls(t *testing.T) {
	w := httptest.NewRecorder()
	showControls(w, httptest.NewRequest(http.MethodGet, "/controls", nil))
	body := w.Body.String()
	if w.Code != http.StatusOK || strings.Contains(body, "/dist/app.js") {
		t.Fatalf("unexpected standalone controls response %d", w.Code)
	}
	for _, want := range []string{
		`data-fj-menu="campaign-links"`, `href="/dashboard"`,
		"/dist/controls.js", "/dist/controls.css",
		`data-fj-tab="audience"`, `id="audience" data-fj-panel>Club members`,
		`data-fj-disclosure="notes"`, `id="notes" hidden`,
		`data-fj-open="preview"`, `<dialog id="preview"`, "data-fj-close",
	} {
		if !strings.Contains(body, want) {
			t.Errorf("missing %q", want)
		}
	}
}

func TestPanelTextIsEscaped(t *testing.T) {
	var html bytes.Buffer
	err := controlsView.ExecuteTemplate(&html, "tabs", []panel{{"one", "Audience", "<Club>"}})
	if err != nil || !strings.Contains(html.String(), "&lt;Club&gt;") {
		t.Fatalf("expected escaped panel text, got %q, %v", html.String(), err)
	}
}
