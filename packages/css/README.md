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

## Micro-interactions in plain HTML

These pieces need only `style.css`. The behaviour notes say what your script must do; the React components (`HoldButton`, `SlideToConfirm`, `RollingNumber`) do it for you. All movement turns off under `prefers-reduced-motion: reduce` and inside `data-fjord-motion="none"` or `"reduced"` on any ancestor, including `<html>`. The states still change, at once.

### Hold to confirm

```html
<button class="fj-button fj-hold" type="button" data-tone="danger" data-state="idle"
  style="--fj-hold-time:1000ms" aria-describedby="hold-hint">
  <span class="fj-hold-fill" aria-hidden="true"></span>
  <span class="fj-hold-label">Hold to delete</span>
</button>
<span id="hold-hint" class="fj-micro-sr">Press and hold to confirm</span>
<span role="status" class="fj-micro-sr"></span>
```

Set `data-state="holding"` on pointerdown and on Enter or Space keydown (ignore `repeat`), and start a timer for the hold time. The fill runs for `--fj-hold-time`. When the timer fires, set `data-state="done"`, write the result to the status and act. On pointerup, pointerleave, pointercancel, keyup or blur before then, clear the timer and set `data-state="idle"`. A click that arrives with no press before it comes from assistive technology: set `data-state="armed"`, announce "Activate again to confirm" and confirm on the next activation.

### Slide to confirm

```html
<div class="fj-slide" data-state="idle" style="--fj-slide-progress:0">
  <span class="fj-slide-fill" aria-hidden="true"></span>
  <span class="fj-slide-text" aria-hidden="true">Slide to send</span>
  <span class="fj-slide-thumb" role="slider" tabindex="0" aria-label="Slide to send"
    aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0%" aria-describedby="slide-hint">
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>
  </span>
  <span id="slide-hint" class="fj-micro-sr">Slide to the end, or press Enter, to confirm</span>
  <span role="status" class="fj-micro-sr"></span>
</div>
```

Write the thumb position (0 to 1) to `--fj-slide-progress` and keep `aria-valuenow` in step. While a pointer drags the thumb, set `data-state="dragging"`. If it is let go short of the end, set `data-state="settling"` and progress 0: it springs back, the only overshoot Fjord allows. Arrow keys and Page Up or Page Down step it, Escape resets, End or Enter confirm. On confirm, set `data-state="done"`, progress 1 and `aria-valuetext`, and announce the result in the status.

### Rolling number

```html
<span class="fj-rolling">
  <span class="fj-micro-sr" aria-live="polite" aria-atomic="true">1,280</span>
  <span class="fj-rolling-digits" aria-hidden="true">
    <span class="fj-roll" style="--fj-digit:1"><span><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></span></span>
    <span class="fj-roll-mark">,</span>
    <span class="fj-roll" style="--fj-digit:2"><span><!-- 0 to 9 --></span></span>
    <span class="fj-roll" style="--fj-digit:8"><span><!-- 0 to 9 --></span></span>
    <span class="fj-roll" style="--fj-digit:0"><span><!-- 0 to 9 --></span></span>
  </span>
</span>
```

To change the value, update the hidden text and each column's `--fj-digit`. Reuse columns from the right so units stay units.

### Skeleton to content

```html
<div class="fj-skeleton-morph" aria-busy="true">
  <span class="fj-skeleton" aria-hidden="true" style="height:3rem"></span>
  <p>Loaded content</p>
</div>
```

Both share one grid cell, which keeps the larger of the two. When the content is ready, set `aria-busy="false"`: the skeleton fades out where it stands while the content fades in, so nothing below moves. Size the skeleton like the content, or render the content while busy (it stays hidden), so the cell does not grow.

### Finishing touches on existing controls

- `Slider` and `RangeSlider` stretch a few pixels past their ends while dragged beyond them and settle back on release. The value never leaves its bounds.
- A default `.fj-choice` switch thumb stretches toward its travel while pressed.
- A trailing layer follows the `.fj-tabs` underline, so a change of tab reads as a short stretch.
- Add `class="fj-check"` to a checkbox (`<Checkbox className="fj-check" />` in React) to draw its check when it is ticked. Plain checkboxes stay native, and glass materials, forced colors and the contrast preset keep their own boxes.

### Sounds

Sounds are off by default. Opt a region in with `data-fjord-sound="on"` and opt a part back out with `data-fjord-sound="off"`. Fjord synthesizes short ticks with Web Audio, with no audio files, and only from a user action: `Switch` toggles, `HoldButton` and `SlideToConfirm` confirm. From your own handlers, call `playFjordSound(event.currentTarget, 'tick')` from `@caskstack/fjord-react`. The kinds are `tick`, `on`, `off`, `confirm` and `cancel`.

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
