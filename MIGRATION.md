# Moving from 0.17.0-alpha.0 to 2.5.2

## Coming from 2.5.1

Update all ten packages together. Public signatures and version 1 saved layouts are unchanged.

- Give each account and dataset its own `DataGrid.storageKey`. A key change discards active edits, selection, filters and other local view state. For grids without persistence, set React's `key` to the dataset identity.
- Treat widget IDs as opaque. Dashboards synchronize within and across tabs. A removed storage entry restores defaults. A conflicting save reloads the layout and asks you to retry. Independent resizing and visibility changes survive editing. This check does not make localStorage transactional.
- Custom assistant transports should send text chunks and a final report containing a valid filter suggestion and a nonempty `groups` array. Each unique selected group needs a name, a nonnegative integer count and a finite total. Malformed results offer retry.
- Initial dates past 275760-09-13 start empty. Controlled period changes clear outdated announcements. After keyboard dismissal with the pointer elsewhere, hovering a tooltip opens it again. Firefox glass no longer depends on recognizing the reduced transparency preference.
- Existing esbuild-based starters can update their dev dependency to `^0.28.2` and regenerate their lockfile.

## Coming from 2.5.0

Update all Fjord archives together. Public signatures are unchanged.

- **Vue `FjordDialog`** ignores `cancel` events that bubble from nested controls, so dismissing a file picker no longer closes the dialog. Escape still requests a close.
- **`SmartForm`** starts an invalid initial date value as empty, matching the blank native input. Optional date fields submit `''`; required ones ask for a date.
- **`PeriodSwitcher`**, when controlled, announces the latest choice even if an earlier click commits late.
- **`AnalyticsDashboard`** calls `onWidgetsChange` when another view with the same `storageKey` changes the layout. Saving a widget that view removed announces the removal and leaves storage unchanged.
- **`Popover` tooltips** dismissed with Escape stay hidden until the pointer leaves and re-enters the trigger, focus leaves and returns, or the trigger is clicked.

## Coming from 2.4.0

Upgrade all Fjord archives together. The optional `liquid` flag works on Chart, PeriodSwitcher and chart widgets. Saved dashboards keep their existing settings. Choose **Edit → Liquid glass** to enable the new finish. The [report assistant](examples/assistant/README.md) is an optional Studio example. The CLI report starter accepts an `Assistant` component and works without it.

## Coming from 2.3.0

Update Fjord packages together. Workspace uses the new Charts export `chartIssue` to explain incompatible displays. Existing version 1 dashboard layouts still load. Widget fields `brush`, `glow` and `patterns` are optional. Set `rangeControls={false}` when a parent filters the entire report. Use one layout key per account and report.

The Workspace starter now includes `report.tsx` alongside `app.jsx`. Generate it in a new directory to compare with an existing project. Its sample remote grid uses `queryGridRows` before pagination. Server-mode downloads cover only the current page. Plot zoom leaves the chart table and CSV unchanged.

## Coming from 2.2.1

Update the Fjord archives together to keep peer versions aligned. Public package APIs are unchanged. The new report controls are Studio examples that you can copy from the Motion Gallery. Import Fjord CSS before the copied styles. Saving a report replaces one browser-local snapshot under `fjord-studio-report`. The gallery simulates saves without using storage.

For local compatibility checks, install the Playwright Firefox and WebKit builds and Python 3. After building, `npm run test:compat` checks the offline manual in all three engines and runs the Studio motion scenarios in Firefox and WebKit. The Chromium scenarios run with `npm run test:browser`.

## Coming from 2.2.0

Update the ten archives together. Public signatures are unchanged.

- Disabling SlideToConfirm or pressing Escape during a drag cancels the gesture. Start a fresh drag to confirm.
- SmartForm rejects impossible calendar dates, including invalid initial values. Supply valid HTML date strings or leave optional dates empty.
- FjordDialog requests closure on Escape and waits for the parent to update its model. Bind v-model or handle update:modelValue.
- Dense sparklines repaint on theme changes. Explicit series colours stay fixed even when their hex digits match a default colour.
- PeriodSwitcher discards a pending announcement when another period takes its place.

## Coming from 2.1.0

Update all ten archives together. No exports were removed and no props were renamed.

- **Chart colours in dark mode.** Charts that use the default palette now draw a lighter partner of each colour under a dark colour scheme, so outlines and bars reach 4.5:1 against dark and glass surfaces. Colours you pass in `series` are drawn exactly as given. Under forced colours charts use system colours as before.
- **Glow lines have a core.** With `finish="glow"`, line and radar charts draw a thin, lighter core over each line in dark mode. It ignores the pointer.
- **Brush resets between data sets.** When a chart's labels change, a range set with the brush is cleared instead of carrying over.
- **New:** `kind="radar"` needs at least three labels and nonnegative values. `PeriodSwitcher` ships from the charts package.

## Coming from 2.0.0

Update all ten archives together. No exports were removed and no props were renamed. The changes below are about motion and timing.

The CSS now animates some elements that used to change at once. Accordion and Collapsible panels grow and shrink, one underline moves between tabs, switch thumbs slide, buttons scale to 0.97 while pressed, and alerts, field errors, toasts, notifications and board cards fade in. Progress bars with a `value` ease to new values and are restyled with a custom appearance. Charts now animate on mount, on inspection and when data or series change. To opt out, set `data-fjord-motion="none"` or `"reduced"` on a container or on `<html>`. `prefers-reduced-motion: reduce` already turns all of it off. Dialogs, drawers, popovers and menus are unchanged.

More in 2.1.0:

- **Exit fades change callback timing.** With motion on, toasts and notification rows fade out before they are removed. `GlassToast` `onDismiss` and `NotificationCenter` `onChange` for a dismissal now fire after the fade, up to about 280ms later. With motion off they still fire in the same task. If code reads state right after a dismiss click, wait for the callback instead.
- **List and kanban reorders animate.** They use a view transition, so for under 300ms a card in flight does not take pointer clicks. Keyboard use is never blocked. If your app starts its own view transition at the same moment, one of the two is skipped. The reorder itself still applies.
- **Chart entries are shorter.** They now settle within 300ms, down from up to 600ms, with a shorter stagger. Hidden series fade out, and brushing changes the span with a morph. `brush` now also works on bar and combo charts. The new `patterns` config option and per-series `pattern` are opt-in, and apply to bars and areas.
- **Existing controls move a little more.** `Slider` and `RangeSlider` stretch up to 10px past their ends while dragged and settle back. The default switch thumb stretches while pressed, and a trailing layer follows the tab underline. These skip glass materials and the contrast preset, and all of them stop with the opt-outs above.
- **Opt-in pieces.** The drawn checkbox check (`.fj-check`), the skeleton morph (`.fj-skeleton-morph`) and UI sounds (`data-fjord-sound="on"`) are all opt-in. The new `HoldButton`, `SlideToConfirm`, `RollingNumber` and `AmbientBackground` components are additive.

Chart props `finish` (default `flat`) and `brush` (default `false`) are optional, so existing charts keep their look. Image downloads finish any running chart entry before capture. Fjord Vue adds eight agent run components, and `FjordPlugin` now registers 15 components instead of seven.

## Coming from 1.3.x

Update the Fjord archives you already use together. Existing React, DOM, Blade and Go entry points remain available. Charts now reject missing or blank series names and point labels. Give each series and point a readable name. Check custom legends with the keyboard and with motion disabled.

Workspace and Vue are optional. Use the [local starter instructions](README.md#install-fjord-20) while Pages still serves 1.x. For Workspace install React 19, React DOM, Fjord React, Charts and CSS. For Vue install Vue 3.5, Fjord DOM and CSS alongside Fjord Vue. Import the shared stylesheet once. See the [2.0 guide](ROADMAP-2.0.md) for framework coverage.

The [1.3 manual](https://caskstack.github.io/fjord/docs/1.3.0/) is a standalone HTML file. Save a copy with your matching archives. Pages serves the current release, and later deployments may replace its files.

The optional [Charts package](packages/charts/README.md) uses a separate import. Existing LineChart, BarChart, TrendChart, DonutChart and MetricCard imports need no changes.

## Coming from 1.1.x

No UI changes are required. The new [MCP tools](packages/mcp/README.md) are optional. Install the new CLI for `fjord mcp` or use the standalone server. Package downloads include ten archives in 2.0.

## Coming from 1.0.x

Update CSS and React or DOM together. React bundles the motion code. If you copy the DOM package directly, serve `morph.js` beside `index.js`. No component props have changed. Liquid is the default. For the previous opening style, set `data-fjord-motion="spring"` on a container. Reduced and None skip the morph. Test opening Actions, choosing Rename draft, dismissing with Escape and reopening during the return animation.

## Coming from 0.28.0-beta.0

Fjord 1.0 keeps the previous beta's component imports, declarations and CSS conventions. Update related archives together and retain the 0.28 downloads and lockfile for rollback. The release manifest now identifies the intended channel as `latest`. The archive URLs still track the latest Pages deployment. No npm or Packagist publication is implied.

Test an actual app with your fonts and backgrounds. Exercise the keyboard path from Actions through Rename draft, including validation, Escape and focus return. Check the scheduler on a narrow screen and verify your own server-rendered forms with JavaScript disabled. Report any regression with the archive version, browser and a minimal example.

## Coming from 0.27.0-beta.0

Existing imports and dashboard starters continue to work. Save [release.json](https://caskstack.github.io/fjord/npm/release.json) and SHA256SUMS with the six archives for a reproducible install. The download URLs change contents on deployment. Use the default React dashboard starter with Pages today. The new `--npm` option pins the matching React package version for use after registry publication.

## Coming from 0.26.0-beta.0

Update CSS and either Glass or React together. The [scheduler](https://caskstack.github.io/fjord/docs/#schedule) now responds to its own width. Remove any duplicate mobile overrides copied from the demo. In a shrink-to-fit layout, give the scheduler a track or wrapper with an explicit width so its inline-size container has room to expand.

WebGL pointer lighting uses the last sample before the next animation frame. If taking a snapshot after moving the pointer, wait for that frame. Large canvases on high-density screens can have smaller backing buffers. Read the actual canvas width and height for pixel sampling. Existing CSS sizes, pressure response and highlight defaults are unchanged.

## Coming from 0.25.0-beta.0

Update the stylesheet and the package handling glass interaction. Standard and glass buttons and single-line fields now share a 2.75rem minimum height. Glass controls inherit the app font family. Editable text uses regular weight at 1rem even inside small, bold labels. Review fixed-height wrappers and narrow toolbars, especially segmented actions that used to fit in 36px.

Set `--fj-control-size: 3rem` on a container for larger targets. Use `--fj-raised-shadow: none` to flatten secondary surfaces such as token buttons and board actions. An explicit `--fj-glass-shadow` wins. No React, Go or Blade markup changes are needed.

## Coming from 0.24.0-beta.0

Update the stylesheet with React or standalone Glass. No markup changes are required. WebGL now uses the same soft highlight defaults as the stylesheet. Explicit `highlight` options and `--fj-glass-highlight` values still take precedence. Check large canvas controls and uneven corners, where refraction now follows each corner individually and stays within 22 CSS pixels of the edge.

In the [Glass Designer](https://caskstack.github.io/fjord/docs/#glass-designer), enable **Show refraction grid** and compare **Edge width** with **Lens depth**. Set `--fj-glass-bevel: .2` for a narrower bend. The default is .32. Pressure changes the direction of the broad shadow. Custom `--fj-glass-shadow` values are preserved.

## Coming from 0.23.0-beta.0

Update CSS, Glass and React together. The default glass highlight is now 12%. Reflections stay near the edges and nested controls track their own highlights. The [Glass Designer](https://caskstack.github.io/fjord/docs/#glass-designer) still exports explicit `--fj-glass-highlight` overrides.

Nearby toolbar buttons now join visually during a press. Toolbars establish a positioning context and reserve `::before` for this effect. If you already use that pseudo-element or depend on a different containing block, set `fusion={false}` on React Toolbar or `data-fjord-fusion="none"` on the native toolbar. Other button rows opt in with `data-fjord-fusion=""`. Use the [toolbar example](https://caskstack.github.io/fjord/docs/#Toolbar) to check pointer and keyboard behavior.

## Coming from 0.22.0-beta.0

Update CSS and React together. No new props are required. React menus and popovers keep the `popover` attribute after dismissal so the browser can finish the visual transition. Use `:popover-open`, the trigger’s `aria-expanded` or the panel’s `hidden` state when checking visibility. For dialogs, use `open`. Focus returns immediately and the closing surface is inert during the 160 ms exit. Keep controlled dialogs mounted through dismissal if you want that exit to play.

Check the [dropdown](https://caskstack.github.io/fjord/docs/#GlassDropdown) near a viewport edge and the [bottom sheet](https://caskstack.github.io/fjord/docs/#Drawer) with Escape. Review app styles that override `scale`, `translate`, `opacity` or `transition`. Set `data-fjord-motion="none"` on the surrounding region for instant changes. Older browsers may switch immediately, including engines that cannot evaluate the transparency preference.

## Coming from 0.21.0-beta.0

Update the CSS and React or standalone glass packages together. Existing markup still works. Check custom shadows on fields, actions and cards. Tabs, single selections, current dock links and calendar views can now show a moving lens. Keep one current item per dock and use `aria-current="false"` or omit the attribute on inactive links.

The moving lens requires CSS anchor positioning and backdrop filtering. Browsers without these features and users who prefer reduced motion get a static selection. Engines that cannot evaluate the reduced-transparency query may show opaque surfaces and a static tab indicator. Fields retain their inset lighting. The optional JavaScript refraction runs only during travel in supporting browsers. Test keyboard navigation and switch directions mid-slide in the [gallery](https://caskstack.github.io/fjord/docs/#controls).

## Coming from 0.20.0-beta.3

Update the stylesheet and the React or standalone glass bundle together. No markup changes are needed. Standalone code assigning a mounted slider’s `.value` directly should dispatch an `input` or `change` event so the fill follows it. Native interaction, form reset and React updates synchronize automatically.

In the [gallery](https://caskstack.github.io/fjord/docs/#controls), drag **Sun height** under **Art**, release, then use an arrow key. The track should remain filled to the thumb. Press and pull **Save draft** horizontally to check the spring. Vertical swipes should still scroll the page. Tab rails retain horizontal scrolling.

## Upgrade one workspace first

1. Save the current CSS, package archives, checksums and lockfile for rollback. Follow the [install instructions](README.md#install-fjord-10) to update CSS and the packages you use together. React consumers need React 19. Rebuild bundled styles and remove any older duplicate stylesheet.
2. Keep existing HTML and component names. Applications already using a material scope will see glass applied to more controls, including editors, dialogs, notifications and chat. Check custom rules that set backgrounds, borders and shadows. Unlayered app CSS can override the Fjord layers.
3. Start with a single group. An opaque child is useful for long passages. Existing applications can keep their default appearance outside the scope.

```jsx
import '@caskstack/fjord-css'
import { FjordProvider, Card, Drawer } from '@caskstack/fjord-react'

export function Review() {
  return <FjordProvider material="glass" background="aurora">
    <Card material="solid">Review the final copy before scheduling.</Card>
    <Drawer placement="bottom" trigger="Details" title="Delivery">
      Local time applies to each recipient.
    </Drawer>
  </FjordProvider>
}
```

For HTML and Go templates, put `data-fjord-material="glass"` and `data-fjord-background="aurora"` on the section. Use `data-fjord-material="solid"` for a local override. Blade dialogs accept `drawer="bottom"` or `drawer="end"`. See the [Laravel examples](integrations/laravel/README.md) and [Go starter](examples/laravel-go/README.md).

## New opt-in behavior

- Use `Popover tooltip` for short, noninteractive hints. Keep interactive content in a click-open popover. Set `contextMenu` on GlassDropdown to enable right-click and Shift+F10 on its trigger. Retain the visible trigger for touch.
- Existing AssistantChat responders still return the completed text. Call `update({status, partial})` with the current tool label and full preview text while the promise is pending. Respect the abort signal. Only the final response enters the conversation history. The optional voice state visualizes an input supplied by your app. The dashboard simulates voice and tool activity locally.
- For enhanced lenses, set `--fj-glass-depth` and `--fj-glass-dispersion` between 0 and 1. Depth defaults to 0.5. Omit dispersion to retain the renderer default. The SVG path skips color separation for large surfaces and reduced motion. These effects require the optional lens renderer. A CSS-only page still gets the surface finish.
- CLI starters now use Glass and Aurora. Existing projects are unchanged. Generate into an empty directory and compare files before adopting new defaults.

## Verify and roll back

Check the editor, selected segments, overlays, keyboard focus and long messages in light and dark modes. Exercise solid, reduced transparency, forced colors and reduced motion with your actual brand colors. Test the fallback when graphics acceleration is unavailable. See [accessibility coverage](ACCESSIBILITY.md).

To revert, remove new optional props and restore the previous dependencies, lockfile and CSS as a set. Rebuild the app and verify its cached assets point at the same version. The demos require no database migration.
