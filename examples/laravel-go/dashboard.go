package main

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

type channelStats struct {
	Channel   string `json:"channel"`
	Delivered int    `json:"delivered"`
	Clicks    int    `json:"clicks"`
}

func showDashboard(_ *web.Request) *web.Response {
	return inertia.Render("Dashboard", inertia.Props{
		"reports": map[string][]channelStats{
			"7":  {{Channel: "Email", Delivered: 900, Clicks: 72}, {Channel: "SMS", Delivered: 300, Clicks: 48}},
			"30": {{Channel: "Email", Delivered: 4000, Clicks: 550}, {Channel: "SMS", Delivered: 1000, Clicks: 200}},
		},
	})
}
