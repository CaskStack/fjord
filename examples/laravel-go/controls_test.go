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

func TestAppearanceChoices(t *testing.T) {
	for _, tc := range []struct{ query, material, theme, background string }{
		{"", "glass", "light", "fjord"},
		{"?material=solid&theme=dark&background=brand", "solid", "dark", "brand"},
		{"?material=crystal&theme=dark&background=aurora", "crystal", "dark", "aurora"},
		{"?material=unknown&theme=unknown&background=unknown", "glass", "light", "fjord"},
	} {
		w := httptest.NewRecorder()
		showControls(w, httptest.NewRequest(http.MethodGet, "/controls"+tc.query, nil))
		html := w.Body.String()
		for attr, value := range map[string]string{"material": tc.material, "mode": tc.theme, "background": tc.background} {
			if !strings.Contains(html, `data-fjord-`+attr+`="`+value+`"`) ||
				!strings.Contains(html, `<option value="`+value+`" selected>`) {
				t.Errorf("query %q did not select %s %q", tc.query, attr, value)
			}
		}
	}
}
