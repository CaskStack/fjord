package main

import (
	"encoding/json"
	"net/http"
	"testing"
)

func TestDashboardReports(t *testing.T) {
	v := visit(t, startDemo(t))
	req, err := http.NewRequest("GET", v.origin.String()+"/dashboard", nil)
	if err != nil {
		t.Fatal(err)
	}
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
			Reports map[string][]channelStats
		}
	}
	if err := json.NewDecoder(res.Body).Decode(&page); err != nil {
		t.Fatal(err)
	}
	if res.StatusCode != 200 || page.Component != "Dashboard" || len(page.Props.Reports) != 2 {
		t.Fatalf("unexpected dashboard response %+v", page)
	}
	for days, totals := range map[string][2]int{"7": {1200, 120}, "30": {5000, 750}} {
		rows := page.Props.Reports[days]
		if len(rows) != 2 || rows[0].Channel != "Email" || rows[1].Channel != "SMS" ||
			rows[0].Delivered+rows[1].Delivered != totals[0] || rows[0].Clicks+rows[1].Clicks != totals[1] {
			t.Fatalf("unexpected data for %s days %+v", days, rows)
		}
	}
}
