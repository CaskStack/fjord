package main

import (
	"bytes"
	_ "embed"
	"html/template"
	"net/http"
	"slices"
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

type appearanceChoice struct {
	Name, Label, Value string
	Values             []string
}

// Keep the server-rendered attributes and the form's selected options in sync.
func appearance(r *http.Request, name, label string, values ...string) appearanceChoice {
	value := r.URL.Query().Get(name)
	if !slices.Contains(values, value) {
		value = values[0]
	}
	return appearanceChoice{name, label, value, values}
}

type campaignControls struct {
	Material, Theme, Background appearanceChoice
	Tabs                        []panel
	Notes                       disclosure
	Preview                     dialog
}

func showControls(w http.ResponseWriter, r *http.Request) {
	sample := campaignControls{
		Material:   appearance(r, "material", "Material", "glass", "crystal", "frosted", "elevated", "solid"),
		Theme:      appearance(r, "theme", "Theme", "light", "dark"),
		Background: appearance(r, "background", "Background", "fjord", "aurora", "glacier", "midnight", "arctic", "sunset", "brand"),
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
