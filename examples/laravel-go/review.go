package main

import (
	"crypto/rand"
	"fmt"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"go.laravel.com/web"
)

// This local worker holds one review per session. Keep the raw subject only
// while the worker is active. The public snapshot contains observations.
type reviewJob struct {
	ID           string   `json:"id"`
	Revision     int      `json:"revision"`
	Version      int      `json:"version"`
	State        string   `json:"state"`
	Progress     int      `json:"progress"`
	Results      []string `json:"results"`
	step, expiry *time.Timer
}

func (j *reviewJob) stopWorker() {
	if j.step != nil {
		j.step.Stop()
		j.step = nil
	}
}

type reviewStore struct {
	mu                 sync.Mutex
	jobs               map[string]*reviewJob
	interval, lifetime time.Duration
}

func newReviewStore() *reviewStore {
	return &reviewStore{
		jobs:     make(map[string]*reviewJob),
		interval: 750 * time.Millisecond,
		lifetime: 10 * time.Minute,
	}
}

func (s *reviewStore) invalidate(owner string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.remove(owner)
}

// Caller holds mu.
func (s *reviewStore) remove(owner string) {
	if j := s.jobs[owner]; j != nil {
		j.stopWorker()
		j.expiry.Stop()
		delete(s.jobs, owner)
	}
}

// A timer per stage gives the user time to cancel even on fast machines.
// Every update rechecks identity under the same lock as cancel and expiry.
func (s *reviewStore) start(owner string, d draft) *reviewJob {
	s.remove(owner)
	j := &reviewJob{ID: rand.Text(), Revision: d.Revision, Version: 1, State: "queued", Results: []string{}}
	s.jobs[owner] = j
	j.expiry = time.AfterFunc(s.lifetime, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if s.jobs[owner] == j {
			s.remove(owner)
		}
	})
	j.step = time.AfterFunc(s.interval, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if s.jobs[owner] != j || (j.State != "queued" && j.State != "running") {
			return
		}
		j.Version++
		switch j.Progress {
		case 0:
			j.State, j.Progress = "running", 10
		case 10:
			j.Results = append(j.Results, fmt.Sprintf("Length: %d of 60 characters.", utf8.RuneCountInString(d.Subject)))
			j.Progress = 40
		case 40:
			j.Results = append(j.Results, fmt.Sprintf("Word count: %d.", len(strings.Fields(d.Subject))))
			j.Progress = 70
		case 70:
			j.step = nil
			j.Progress = 100
			switch {
			case strings.Contains(d.Subject, "{{") || strings.Contains(d.Subject, "}}"):
				j.State = "failed"
				j.Results = append(j.Results, "Replace the unfinished merge field before approval.")
			case strings.ContainsAny(d.Subject, "\r\n"):
				j.State = "failed"
				j.Results = append(j.Results, "Use a single line for the subject.")
			default:
				j.State = "awaiting_approval"
				result := "Punctuation: no repeated marks."
				if strings.Contains(d.Subject, "!!") || strings.Contains(d.Subject, "??") {
					result = "Punctuation: consider removing repeated marks."
				}
				j.Results = append(j.Results, result)
			}
			return
		}
		j.step.Reset(s.interval)
	})
	return j
}

type reviewReply struct {
	Job      *reviewJob `json:"job"`
	Revision int        `json:"revision"`
	Error    string     `json:"error,omitempty"`
}

// Marshal while holding mu so version, state, progress and results agree.
func reply(j *reviewJob, revision, status int, message string) *web.Response {
	return web.JSON(reviewReply{j, revision, message}).WithStatus(status).WithHeader("Cache-Control", "no-store")
}

func (s *reviewStore) status(r *web.Request) *web.Response {
	d, _ := r.Session().Value[draft]("draft")
	s.mu.Lock()
	defer s.mu.Unlock()
	return reply(s.jobs[r.Session().ID()], d.Revision, 200, "")
}

type reviewRequest struct {
	ID       string `json:"id"`
	Revision int    `json:"revision"`
}

func (s *reviewStore) command(action string) func(*web.Request) *web.Response {
	return func(r *web.Request) *web.Response {
		owner := r.Session().ID()
		d, _ := r.Session().Value[draft]("draft")
		form, err := r.Bind[reviewRequest]()
		s.mu.Lock()
		defer s.mu.Unlock()
		j := s.jobs[owner]
		respond := func(status int, message string) *web.Response { return reply(j, d.Revision, status, message) }
		if err != nil || (action == "start") != (form.ID == "") {
			return respond(422, "Invalid review request.")
		}
		if d.Revision == 0 || form.Revision != d.Revision {
			return respond(409, "Save or reload the latest draft before reviewing.")
		}
		if action == "start" {
			if j == nil && len(s.jobs) >= 256 {
				return respond(503, "Review queue is full. Try later.")
			}
			if j == nil || j.State == "failed" || j.State == "cancelled" {
				j = s.start(owner, d)
			}
			return respond(200, "")
		}
		if j == nil || j.ID != form.ID || j.Revision != d.Revision {
			return respond(404, "Review not found.")
		}
		switch action {
		case "cancel":
			if j.State == "cancelled" {
				return respond(200, "")
			}
			if j.State == "approved" || j.State == "failed" {
				return respond(409, "This review is already complete.")
			}
			j.stopWorker()
			j.State = "cancelled"
		case "approve":
			if j.State == "approved" {
				return respond(200, "")
			}
			if j.State != "awaiting_approval" {
				return respond(409, "This review is not ready for approval.")
			}
			j.State = "approved"
		}
		j.Version++
		return respond(200, "")
	}
}
