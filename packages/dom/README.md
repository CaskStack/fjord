# Fjord DOM

Enhance server-rendered HTML with tabs, disclosures, action menus and native modal dialogs. This ES module has no runtime dependencies and includes TypeScript declarations.

```sh
npm install https://caskstack.github.io/fjord/npm/dom.tgz https://caskstack.github.io/fjord/npm/css.tgz
```

In a bundled entry point, import the stylesheet once and mount after rendering the page.

```js
import '@caskstack/fjord-css'
import { mountFjord } from '@caskstack/fjord-dom'

const ui = mountFjord(document)
```

Without a bundler, serve `index.js` and `morph.js` from the same directory. Import `index.js` by URL in a module script and load the CSS separately.

```html
<div data-fj-tabs class="fj-tabs">
  <div data-fj-tablist aria-label="Campaign results">
    <button type="button" data-fj-tab="reach">Reach</button>
    <button type="button" data-fj-tab="activity">Activity</button>
  </div>
  <section data-fj-panel id="reach">1,200 delivered</section>
  <section data-fj-panel id="activity">120 clicks</section>
</div>

<button type="button" class="fj-button" data-fj-disclosure="summary">Details</button>
<p id="summary" hidden>Click rate is clicks divided by deliveries.</p>

<button type="button" class="fj-button" data-fj-open="preview">Preview</button>
<dialog id="preview" class="fj-modal" aria-labelledby="preview-heading">
  <h2 id="preview-heading">Campaign preview</h2>
  <button type="button" class="fj-button" data-fj-close>Close</button>
</dialog>
```

- Use unique target IDs without a leading hash. Keep each target inside the same mounted root as its buttons. Use a single behavior per button and a separate target for each tab.
- Tabs activate with arrow keys, Home and End. Set `aria-selected="true"` on the initial tab or let the first enabled tab activate. Use `aria-orientation="vertical"` for Up and Down navigation. Leave panels visible in the original HTML to expose their content before enhancement.
- A disclosure reflects its target's initial `hidden` state. Multiple buttons may toggle the same content.
- Use a labeled native `dialog` in browsers supporting `showModal()`. Native Escape and close buttons return focus to the opener.
- Mount once per non-overlapping document, element or shadow root. New descendants are observed automatically. Use `ui.refresh()` before interacting synchronously with newly inserted controls. Release with `ui.destroy()` when removing the root. Repeated mounts of the same root share a controller until every handle is released. The final release closes dialogs opened by the controller and restores managed attributes.

## Action menus

Place the actions immediately after a hidden trigger so links and submit buttons remain usable before JavaScript loads. Give each trigger its own panel. Use native buttons or links with an `href`. Nested menus and form fields inside a menu are unsupported.

```html
<div class="fj-glass-dropdown">
  <button type="button" class="fj-liquid" data-fj-menu="draft-actions" hidden>Actions</button>
  <div class="fj-liquid fj-glass-menu" id="draft-actions">
    <a href="/drafts/preview">Preview</a>
    <button type="submit" name="action" value="duplicate">Duplicate</button>
    <button type="button" disabled>Publish</button>
  </div>
</div>
```

Place submit actions inside a form or associate them using `form`. Mounting reveals the trigger, collapses the actions and supplies menu semantics. Arrow Down, Enter and Space open on the first available action. Arrow Up opens on the last. Use Up and Down to wrap, Home and End to jump or a letter to find the next matching action. Disabled and hidden items are skipped. Escape and selection return focus to the trigger. Tab, Shift+Tab or clicking outside dismisses the menu. Prefer native `disabled` buttons and omit unavailable links in server markup so the fallback also respects availability.
