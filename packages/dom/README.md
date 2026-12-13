# Fjord DOM

Enhance server-rendered HTML with tabs, disclosures and native modal dialogs. This ES module has no runtime dependencies and includes TypeScript declarations.

```sh
npm install https://caskstack.github.io/fjord/npm/dom.tgz https://caskstack.github.io/fjord/npm/css.tgz
```

In a bundled entry point, import the stylesheet once and mount after rendering the page.

```js
import '@caskstack/fjord-css'
import { mountFjord } from '@caskstack/fjord-dom'

const ui = mountFjord(document)
```

Without a bundler, serve the package's `index.js` locally, import it by URL in a module script and load the CSS separately.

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
