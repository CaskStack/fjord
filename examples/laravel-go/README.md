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

## Standalone controls

Open [campaign details](http://127.0.0.1:8088/controls). Use the arrow keys to switch from Summary to Audience. Use Open workspace to navigate to the editor, campaign stages or analytics. The links remain visible when JavaScript is unavailable. Toggle Delivery notes. Open the preview in a bottom sheet and press Escape to return focus to its button.

Open **Appearance**, choose a material, theme and background, then select **Apply appearance**. Go renders the applied settings into HTML, so you can bookmark the [dark, frosted example](http://127.0.0.1:8088/controls?material=frosted&theme=dark&background=aurora) or use the form with JavaScript disabled. Unknown values fall back to glass, light and fjord respectively. To customize the brand background, set `--fj-brand` in the template stylesheet.

Try the floating **Preview headline** field, adjust the **Headline size** slider and switch on **Featured badge**. Apply the changes or open **Presets** to reset the page. The presets replace all preview settings. This read-only example uses URL parameters, so use sample text only. It accepts up to 60 code points and sizes from 14 to 28 pixels.

The [Go handler](controls.go) serves a read-only page at the same origin as the Laravel Go application using the standard HTTP multiplexer. The [Go templates](controls.html) accept text and unique IDs for tabs, a disclosure and a dialog. The [browser entry](controls.js) bundles the shared CSS, standalone DOM module and optional glass behavior. This route loads neither React nor Inertia. See the [matching Blade components](../../integrations/laravel/README.md#standalone-controls).

## Campaign analytics

Open [the dashboard](http://127.0.0.1:8088/dashboard). Change **Reporting period** from 7 to 30 days to compare 10% and 15% click rates. Toggle **Show click rate** and **Show channel breakdown** independently. The live summary remains visible even with both widgets hidden. Compare the channel bars with the values in the table. Use **Material** and **Dark mode** to change the appearance of the card, chart and table together. This preserves the current period and widget choices.

The [Go handler](dashboard.go) supplies two sample periods. The [React view](Dashboard.tsx) totals clicks and deliveries before calculating the overall rate. Filtering and visibility stay in the browser until reload. The [Livewire dashboard](../../integrations/laravel/README.md#livewire-examples) uses the same figures and controls.

## Campaign handoffs

Open [the planning example](http://127.0.0.1:8088/pipeline). Choose **Writing** and select **Move campaign**. From Writing, return to Brief or advance to Review. The sample campaign lives in its own session entry and leaves subject edits, approval and sending untouched.

The [Inertia form](Pipeline.tsx) uses a native glass select. The [Go handlers](pipeline.go) return the current stage and version on GET. POST checks adjacency and rejects outdated versions. Open the example in two tabs, move in one and submit in the second to see the conflict and the latest stage. Reload after an interrupted request to confirm the result. The [Livewire example](../../integrations/laravel/README.md#livewire-examples) implements the same transitions.

## Liquid glass editor and inbox

The editor uses `GlassInput` and `GlassButton` for the subject and save action. Use **Material** to change the finish on the editor, save dialog and review panel together. The switch preserves your edit and saved revision. The dashboard uses the same [material picker](MaterialPicker.tsx). In the [inbox preview](InboxPreview.tsx), compare the trimmed edit with the server-confirmed subject using `GlassButtonGroup`. Choose a phone or wide inbox with `GlassSelect`, change the text size with `GlassSlider` and try a dark inbox with `GlassSwitch`. The preview uses a fictional sender and illustrates truncation rather than simulating a particular mail client.

Preview settings remain local to the page and reset on reload. Selecting **Saved** leaves the edit untouched. Only **Confirm save** submits the new subject, and reviews use the saved revision.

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

## Review a saved revision

Select **Start review** after saving. The server computes the subject length and word count, checks punctuation and flags unfinished merge fields. Try saving `Hello {{name}}` to see the failure path. Save a corrected subject to clear the previous job. An approved result records a decision for that revision only. It does not send a message.

| Request | Result |
| --- | --- |
| GET /review | Read the current session’s latest snapshot or a null job. |
| POST /review/start | Start a job for the saved revision or retrieve an existing active or approved job. |
| POST /review/cancel | Cancel an outstanding job by ID and revision. |
| POST /review/approve | Confirm results for a job awaiting approval. |

The Inertia page remains responsible for the saved draft. The [review client](Review.tsx) reads versioned JSON snapshots every 400 ms while the job is queued or running. Reloading the page retrieves the current snapshot. Each command includes the saved revision. Start uses an empty ID, while approval and cancellation use the returned job ID. The server limits access to the current session.

If a command response is lost, the client reads the job before offering another action. **Retry status** repeats only the read. Changing the saved revision invalidates the old review. A late reply cannot replace a newer snapshot. The example holds up to 256 session jobs in process, with a ten-minute lifetime. Reload for fresh status after expiry.

## Optimistic preview

React 19 shows the proposed subject during a save. The last confirmed subject and revision stay visible until Inertia returns. Ending the visit removes the temporary preview, including when validation fails. Approval always waits for the server response.

## Run the browser tests

Stop the manual server first. From the repository root after the builds above run

```sh
npx playwright install chromium
npm run test:draft
```

Playwright starts the Go server on loopback port 8088. Set CHROMIUM_PATH to use an existing Chromium installation. The recovery tests simulate both an interrupted request and a lost response after a committed write.

## Deployment boundaries

The demo generates an ephemeral key and uses in-memory sessions. Restarting it clears the drafts. The per-session locking strategy coordinates requests within one process. A production integration needs a persistent application key, authenticated draft ownership, a durable shared store with atomic revision checks and a defined retention policy. Keep application-specific sending and approval logic outside the component library.
