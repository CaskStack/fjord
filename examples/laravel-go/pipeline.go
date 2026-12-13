package main

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

// Planning stages are separate from the draft's approval state.
var stages = []string{"Brief", "Writing", "Review"}

type pipeline struct {
	Stage   int
	Version int
}

type moveRequest struct {
	Stage   string `json:"stage"`
	Version *int   `json:"version"`
}

func showPipeline(r *web.Request) *web.Response {
	current, _ := r.Session().Value[pipeline]("pipeline")
	return inertia.Render("Pipeline", inertia.Props{
		"stage": current.Stage, "version": current.Version, "stages": stages,
	})
}

func moveCampaign(r *web.Request) *web.Response {
	back := web.Redirect("/pipeline")
	form, err := r.Bind[moveRequest]()
	current, _ := r.Session().Value[pipeline]("pipeline")
	if err != nil || form.Version == nil {
		return back.WithError("stage", "Choose a stage and try again.")
	}
	if *form.Version != current.Version {
		return back.WithError("stage", "The campaign changed. Check the current stage and try again.")
	}
	for index, name := range stages {
		if name == form.Stage && (index == current.Stage+1 || index == current.Stage-1) {
			r.Session().Put("pipeline", pipeline{Stage: index, Version: current.Version + 1})
			return back
		}
	}
	return back.WithError("stage", "Choose the previous or next stage.")
}
