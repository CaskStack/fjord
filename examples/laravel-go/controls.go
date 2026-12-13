package main

import (
	"bytes"
	_ "embed"
	"html/template"
	"net/http"
)

//go:embed controls.html
var controlsHTML string

var controlsView = template.Must(template.New("controls").Parse(controlsHTML))

type panel struct {
	ID, Label, Content string
}

type disclosure struct {
	ID, Label, Content string
}

type dialog struct {
	ID, Title, Trigger, Content string
}

type campaignControls struct {
	Tabs    []panel
	Notes   disclosure
	Preview dialog
}

func showControls(w http.ResponseWriter, _ *http.Request) {
	sample := campaignControls{
		Tabs: []panel{
			{"summary", "Summary", "Spring release"},
			{"audience", "Audience", "Club members"},
		},
		Notes:   disclosure{"notes", "Delivery notes", "Times use the winery time zone."},
		Preview: dialog{"preview", "Campaign preview", "Open preview", "Join us for the spring release."},
	}
	var page bytes.Buffer
	if err := controlsView.Execute(&page, sample); err != nil {
		http.Error(w, "Unable to display campaign", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Write(page.Bytes())
}
