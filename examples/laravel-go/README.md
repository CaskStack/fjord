# Campaign drafts with Laravel Go and Inertia

Save a subject line to the current browser session. This example never sends email. The public Studio links to this guide because the example needs a running Go process.

## Run locally

Use Node 24, npm and Go 1.27. From the repository root run

```sh
npm ci
npm run build
cd examples/laravel-go
npm ci
npm run build
go test ./...
go run .
```

Open [the draft editor](http://127.0.0.1:8088). Enter a subject, select **Save draft** and review the text. Escape closes the dialog without submitting. Confirm a save and refresh to see the saved subject and revision. A separate browser profile starts with an empty draft.

## What to try

| Interaction | Expected result |
| --- | --- |
| Save whitespace or 61 characters | The server returns an inline error. The saved revision stays unchanged. |
| Save a subject with spaces at both ends | The saved version reflects the trimmed text. The server counts Unicode code points after trimming. |
| Open two tabs, save in the first and then save in the second | The stale revision is rejected. Review the new server value alongside your unsaved text before confirming another attempt. |
| Cancel a pending save | The editor checks the server again. A write that already completed remains saved. |
| Lose connectivity during submission | The app attempts to read the current revision. If it cannot verify the result, review the saved version after reconnecting. |

## Request lifecycle

The [React page](app.tsx) receives typed page props. It keeps unsaved input separate from the last server response. A native confirmation dialog precedes the Inertia POST to `/draft`. The subject and revision travel in the request body. The pending orb follows the visit and the form locks immediately to prevent repeated submissions.

The [Go handler](main.go) runs inside Laravel's web middleware with CSRF protection. It validates the subject and expected revision. A redirect to `/` supplies the canonical subject, revision and any errors through Inertia. The client never increments a revision locally. A cancelled or interrupted request triggers a read instead of an automatic second write.

## Run the browser tests

Stop the manual server first. From the repository root after the builds above run

```sh
npx playwright install chromium
npm run test:draft
```

Playwright starts the Go server on loopback port 8088. Set CHROMIUM_PATH to use an existing Chromium installation. The recovery tests simulate both an interrupted request and a lost response after a committed write.

## Deployment boundaries

The demo generates an ephemeral key and uses in-memory sessions. Restarting it clears the drafts. The per-session locking strategy coordinates requests within one process. A production integration needs a persistent application key, authenticated draft ownership, a durable shared store with atomic revision checks and a defined retention policy. Keep application-specific sending and approval logic outside the component library.
