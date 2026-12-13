package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"testing"
	"testing/synctest"
	"time"
)

func (v visitor) review(t *testing.T, action string, revision int, id string, status int) reviewReply {
	t.Helper()
	method, path := "GET", "/review"
	var payload bytes.Buffer
	if action != "" {
		method, path = "POST", path+"/"+action
		if err := json.NewEncoder(&payload).Encode(reviewRequest{ID: id, Revision: revision}); err != nil {
			t.Fatal(err)
		}
	}
	req, err := http.NewRequest(method, v.origin.String()+path, &payload)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-XSRF-TOKEN", v.csrf())
	res, err := v.client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var snapshot reviewReply
	if err := json.NewDecoder(res.Body).Decode(&snapshot); err != nil {
		t.Fatal(err)
	}
	if res.StatusCode != status || (status >= 400 && snapshot.Error == "") {
		t.Fatalf("review %q: got HTTP %d (%+v), want %d", action, res.StatusCode, snapshot, status)
	}
	return snapshot
}

func TestReviewLifecycle(t *testing.T) {
	origin := startDemo(t)
	v, other := visit(t, origin), visit(t, origin)
	if v.review(t, "", 0, "", 200).Job != nil {
		t.Fatal("unexpected review before save")
	}
	v.review(t, "start", 0, "", 409)
	v.post(t, `{"subject":"Harvest notes","revision":0}`, v.csrf(), 302)
	other.post(t, `{"subject":"Other","revision":0}`, other.csrf(), 302)
	queued := v.review(t, "start", 1, "", 200).Job
	if queued == nil || queued.State != "queued" || queued.Version != 1 || queued.Results == nil || queued.ID == "" {
		t.Fatalf("queued: %+v", queued)
	}
	if v.review(t, "start", 1, "", 200).Job.ID != queued.ID {
		t.Fatal("duplicate start created a job")
	}
	if other.review(t, "cancel", 1, queued.ID, 404).Job != nil {
		t.Fatal("leaked review")
	}
	v.review(t, "approve", 1, queued.ID, 409)
	cancelled := v.review(t, "cancel", 1, queued.ID, 200).Job
	if cancelled.State != "cancelled" || cancelled.Version <= queued.Version {
		t.Fatalf("cancel: %+v", cancelled)
	}
	v.review(t, "approve", 1, queued.ID, 409)
	newJob := v.review(t, "start", 1, "", 200).Job
	if newJob.ID == queued.ID {
		t.Fatal("job ID reused")
	}
	v.review(t, "cancel", 1, queued.ID, 404)
	deadline := time.Now().Add(8 * time.Second)
	for newJob.State != "awaiting_approval" {
		if time.Now().After(deadline) {
			t.Fatalf("review stalled: %+v", newJob)
		}
		time.Sleep(250 * time.Millisecond)
		latest := v.review(t, "", 0, "", 200).Job
		if latest.ID != newJob.ID || latest.Version < newJob.Version || latest.Progress < newJob.Progress {
			t.Fatalf("stale: %+v", latest)
		}
		newJob = latest
	}
	if len(newJob.Results) != 3 || newJob.Results[0] != "Length: 13 of 60 characters." || newJob.Progress != 100 {
		t.Fatalf("results: %+v", newJob)
	}
	other.review(t, "approve", 1, newJob.ID, 404)
	approved := v.review(t, "approve", 1, newJob.ID, 200).Job
	if approved.State != "approved" || approved.Version != newJob.Version+1 {
		t.Fatalf("approval: %+v", approved)
	}
	if v.review(t, "approve", 1, newJob.ID, 200).Job.Version != approved.Version {
		t.Fatal("repeated approval changed state")
	}
	if v.review(t, "start", 1, "", 200).Job.ID != approved.ID {
		t.Fatal("duplicate start discarded approval")
	}
	v.review(t, "cancel", 1, newJob.ID, 409)
	v.post(t, `{"subject":"New issue","revision":1}`, v.csrf(), 302)
	latest := v.review(t, "approve", 1, newJob.ID, 409)
	if latest.Job != nil || latest.Revision != 2 {
		t.Fatalf("old review after save: %+v", latest)
	}
	v.review(t, "approve", 2, newJob.ID, 404)
}

func TestReviewExpiryAndCancellation(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		s := newReviewStore()
		bad := s.start("one", draft{"Hi {{name}}", 1})
		stopped := s.start("two", draft{"Stop", 1})
		time.Sleep(2 * s.interval)
		synctest.Wait()
		if stopped.Progress != 40 || len(stopped.Results) != 1 || stopped.State != "running" {
			t.Fatalf("partial: %+v", stopped)
		}
		s.invalidate("two")
		time.Sleep(3 * s.interval)
		synctest.Wait()
		if bad.State != "failed" || stopped.Progress != 40 {
			t.Fatalf("failure or invalidation: %+v %+v", bad, stopped)
		}
		time.Sleep(s.lifetime)
		synctest.Wait()
		if len(s.jobs) != 0 {
			t.Fatal("expired jobs retained")
		}
	})
}
