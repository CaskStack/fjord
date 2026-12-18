# Fjord CSS

Fjord styles native HTML, Go templates, Blade and React with a shared stylesheet. Load it once in a bundler entry.

```js
import '@caskstack/fjord-css'
```

```html
<div data-fjord-material="glass">
  <button class="fj-button" type="button">Save draft</button>
</div>
```

[Controls and themes](https://caskstack.github.io/fjord/docs/#controls) · MIT

## Agent run in plain HTML

The agent styles in `agent.css` work on hand-written markup. No script is needed except to append text, change a `data-state` value or handle button clicks. Class names, `data-*` attributes and ARIA roles below match the React and Vue components, so copy them as written. Every element is a native one: a `<details>` is the disclosure, a `<button>` is the action and `role="meter"` is the gauge. Under reduced motion, or inside a `data-fjord-motion="none"` or `"reduced"` ancestor, the shimmer, spinner and fade-in are turned off.

### Status line

Set `data-state` to one of `idle`, `thinking`, `searching`, `calling`, `writing`, `waiting`, `done`, `error` or `stopped`. Add `class="fj-shimmer"` to the label only while the agent is working (`thinking`, `searching`, `calling`, `writing`). The orb is decoration, so its wrapper is `aria-hidden`. Set the orb's `data-state` to match: `thinking`, `searching`, `working`, `composing`, `breathing`, `success`, `error` or `idle`.

```html
<div role="status" class="fj-agent-status" data-state="searching">
  <span aria-hidden="true">
    <span class="fj-orb" data-state="searching" data-appearance="aurora" style="--fj-orb-size:22px">
      <span class="fj-wave"></span>
    </span>
  </span>
  <span class="fj-shimmer">Searching drafts</span>
  <small>12s</small>
</div>
```

### Tool call

A call with arguments or a result is a `<details>`. A call with nothing to show is a plain `<div>` with the same head. The glyph is an inline SVG: use `data-state` of `pending`, `running`, `done`, `error` or `denied`, and swap the shape (`<path d="m4 8.5 3 3 5-6">` for done, `<path d="m5 5 6 6m0-6-6 6">` for error, `<path d="M4.5 8h7">` for denied, a circle otherwise).

```html
<details class="fj-tool" data-state="done">
  <summary class="fj-tool-head">
    <svg class="fj-agent-glyph" data-state="done" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
      fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      <path d="m4 8.5 3 3 5-6" pathLength="1" />
    </svg>
    <code>search_orders</code>
    <span>June 2026</span>
    <small>Completed</small>
  </summary>
  <div class="fj-tool-body">
    <strong>Input</strong>
    <pre tabindex="0">{ "month": "2026-06" }</pre>
    <strong>Result</strong>
    <pre tabindex="0">{ "orders": 412 }</pre>
  </div>
</details>
```

For a failed call add `<p role="alert">Timed out</p>` at the end of `fj-tool-body`.

### Approval

Name the group with `aria-labelledby`. Give each button `type="button"` so it never submits a surrounding form. After the person answers, replace the actions with a status line and set `data-state` to `approved` or `denied`.

```html
<div role="group" aria-labelledby="ask" class="fj-approval fj-pane" data-fjord-material="solid" data-state="pending">
  <strong id="ask">Send this email?</strong>
  <div>To the club list, 412 recipients.</div>
  <code>send_email</code>
  <div class="fj-approval-actions">
    <button class="fj-button" type="button" data-variant="secondary">Deny</button>
    <button class="fj-button" type="button" data-variant="secondary">Always allow</button>
    <button class="fj-button" type="button" data-variant="primary">Approve</button>
  </div>
</div>
```

### Steps

Mark the current step with `aria-current="step"`. The state word in `fj-steps-state` is the text alternative to the glyph.

```html
<section class="fj-steps" aria-labelledby="plan">
  <header><strong id="plan">Plan</strong><small>1 of 2 done</small></header>
  <ol>
    <li data-state="done">
      <svg class="fj-agent-glyph" data-state="done" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
        fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="m4 8.5 3 3 5-6" pathLength="1" />
      </svg>
      <div><span>Find June orders</span><span class="fj-steps-state">Completed</span></div>
    </li>
    <li data-state="active" aria-current="step">
      <svg class="fj-agent-glyph" data-state="running" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
        fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="8" cy="8" r="5.5" pathLength="1" />
      </svg>
      <div><span class="fj-shimmer">Write the summary</span><span class="fj-steps-state">In progress</span><small>Drafting</small></div>
    </li>
  </ol>
</section>
```

### Context meter

`--fj-context` is the used fraction from 0 to 1. Set `data-level` to `ok`, `high` (80% or more) or `full` (95% or more). The visible text is hidden from assistive technology because `aria-valuetext` already carries it.

```html
<div role="meter" aria-label="Context" aria-valuemin="0" aria-valuemax="100" aria-valuenow="84"
  aria-valuetext="84%, 168K of 200K tokens" class="fj-context" data-level="high" style="--fj-context:0.84">
  <span aria-hidden="true" class="fj-context-ring"></span>
  <span aria-hidden="true">84%</span>
  <small aria-hidden="true">168K of 200K tokens</small>
</div>
```

### Streaming text

Wrap each newly received fragment in its own `<span>` and append it. Only the new span fades in, so text already shown stays still. Set `data-streaming` and `aria-busy="true"` while text arrives and remove both when it ends. To keep the DOM small on long replies, merge the oldest spans into one now and then.

```html
<div class="fj-stream" aria-busy="true" data-streaming="true">
  <span>June had</span><span> 412 orders</span>
</div>
```

```js
const stream = document.querySelector('.fj-stream')
function append(text) {
  const span = document.createElement('span')
  span.textContent = text
  stream.append(span)
}
```

### Reasoning

Use `open` and `data-streaming` while the model is reasoning and drop both when it finishes. Once the reader has toggled the disclosure, leave `open` alone.

```html
<details class="fj-reasoning" open data-streaming="true">
  <summary><span class="fj-shimmer">Thinking</span></summary>
  <div>Check June first, then draft the summary.</div>
</details>
```

When it ends, set the summary text to `Thought for 3 seconds` and remove `class="fj-shimmer"`.

### A whole run

A run is a `<section>` with a header, a scrolling `role="log"` and an optional retry row. Each entry in the log is a `<div data-part="...">` holding one of the pieces above. `data-part` is `user`, `text`, `reasoning`, `tool`, `approval` or `steps`. The log is focusable so a keyboard reader can scroll it. Set `aria-busy="true"` on it while the agent works. To follow new output, set `log.scrollTop = log.scrollHeight` after appending, unless the reader has scrolled up.

```html
<section class="fj-agent fj-pane" aria-labelledby="run" data-state="waiting" data-fjord-material="glass">
  <header>
    <div>
      <strong id="run">Research agent</strong>
      <div role="status" class="fj-agent-status" data-state="waiting">
        <span aria-hidden="true"><span class="fj-orb" data-state="breathing" data-appearance="aurora" style="--fj-orb-size:22px"><span class="fj-wave"></span></span></span>
        <span>Waiting for approval</span>
      </div>
    </div>
    <div role="meter" aria-label="Context" aria-valuemin="0" aria-valuemax="100" aria-valuenow="84"
      aria-valuetext="84%, 168K of 200K tokens" class="fj-context" data-level="high" style="--fj-context:0.84">
      <span aria-hidden="true" class="fj-context-ring"></span><span aria-hidden="true">84%</span>
      <small aria-hidden="true">168K of 200K tokens</small>
    </div>
  </header>
  <div class="fj-agent-log" role="log" aria-label="Agent activity" tabindex="0">
    <div>
      <div data-part="user"><strong>You</strong><div>Email the June summary to the club.</div></div>
      <div data-part="text"><div class="fj-stream"><span>June had 412 orders.</span></div></div>
      <div data-part="approval">
        <div role="group" aria-labelledby="ask-run" class="fj-approval fj-pane" data-fjord-material="solid" data-state="pending">
          <strong id="ask-run">Send this email?</strong>
          <code>send_email</code>
          <div class="fj-approval-actions">
            <button class="fj-button" type="button" data-variant="secondary">Deny</button>
            <button class="fj-button" type="button" data-variant="primary">Approve</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
```

While the agent works, add a Stop button to the header (`<button class="fj-button" type="button" data-variant="secondary">Stop</button>`) and call your stop handler on Escape. After an error or a stop, add the retry row after the log:

```html
<div class="fj-agent-retry">
  <span>The agent could not finish.</span>
  <button class="fj-button" type="button" data-variant="secondary">Retry</button>
</div>
```

## Motion

`motion.css` holds every entrance, exit and state change outside the glass morph. All of it uses one ease-out curve, `--fj-motion-ease` (`cubic-bezier(.23,1,.32,1)`), and `--fj-motion-time`, which follows the motion setting and is capped at 0.28s. Motion is off under `prefers-reduced-motion: reduce` and inside any element with `data-fjord-motion="none"` or `"reduced"`, `<html>` included. With motion off, elements appear, leave and reorder at once, and the resting layout is the same.

### Enter and exit

Alerts, field errors, Glass toasts, notification rows, kanban cards and any element with `data-fj-enter` fade and rise into place. Each has a matching way out:

- **Toasts and notification rows.** The React `GlassToast` and `NotificationCenter` fade and slide out, then remove the element. `onDismiss` and `onChange` fire when the fade ends, or in the same task as the click when motion is off. The toast keeps its live region and focus until it is removed. A notification row stops taking clicks as it leaves, and focus moves to the toolbar at once, as before.
- **Alerts and field errors hidden in place.** Setting the `hidden` attribute fades the element out before `display: none` applies.
- **Your own markup.** Set `data-fj-leaving` on any of the elements above. Wait for its `opacity` transition to finish (`element.getAnimations()`), then remove it. With motion off no transition runs, so remove it straight away when `getAnimations()` is empty.

Tab panels only fade in. The old panel goes at once, so two panels never show together. Dialogs, drawers, popovers and menus keep the glass flight in `layer-material.css`. On solid and contrast surfaces they stay still.

### Reorder

`KanbanBoard` and `DashboardBuilder` animate moves with the View Transitions API (`document.startViewTransition`). While a move runs, each card or widget gets its own `view-transition-name` and the `fj-reorder` view-transition class, and `<html>` gets `data-fj-reordering`. Cards slide from the old place to the new one. The rest of the page is not captured, so it stays live and takes clicks throughout. The cards in flight take pointer clicks again once they settle, under 0.3s later; keyboard focus and key presses are never blocked, and a second move made during the slide still lands. `onChange` and `onLayoutChange` fire in the same task as the move. Only the cards on screen wait one frame so the old order can be captured. Without the API, or with motion off, the list updates at once. Drag and drop, the arrow buttons and the column menu work the same either way. Focus returns to the moved card's control and the position is announced in the board's status region.
