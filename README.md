# Fjord UI

An open-source design system by CaskStack. Fjord pairs CSS with React 19 components, Vue 3.5 controls, standalone JavaScript controls and orbs, individual liquid glass controls and optional WebGL2 effects. The packages are available as npm archives on GitHub Pages. They have not been published to the npm registry.

[Documentation](https://caskstack.github.io/fjord/docs/) · [Theme designer](https://caskstack.github.io/fjord/docs/#theme) · [Explore Fjord Studio](https://caskstack.github.io/fjord/) · [Campaign workspace](https://caskstack.github.io/fjord/#workspace)

[Remaining roadmap and review checklist](ROADMAP.md) · [Integration plan and nine-reference checklist](INTEGRATION-PLAN.md) · [Claude handoff](CLAUDE.md)

## Report assistant in 2.5

Build with `npm run studio` and open `dist/index.html#assistant`. Ask for a weekly comparison, inspect the lookup and approve a suggested filter. Analytics, charts and grid exports use the same selection. **Undo filter** restores it. Blocks also offers the assistant. The [React and Vue examples](examples/assistant/README.md) use simulated responses calculated locally.

Use `<Chart liquid finish="glow" config={config} />` for a translucent plot surface, glass bars and smooth unstacked area curves. In an existing dashboard, edit the widget and select **Liquid glass**. Saved layouts keep their previous settings.

## Report blocks in 2.4

Run `npm run studio` and open `dist/index.html#blocks`. Pick **SMS** and **Last week** to compare the rolling total of 1,865 with the three records in the grid. Use **Edit** to try radar or patterns, then **Customize** to rearrange widgets. Zoom changes the plot. Grid filters narrow the grid downloads. **Simulate remote pages** limits those downloads to one page.

The campaign workspace’s **Analytics** tab uses the same dashboard and grid with its week and channel controls. Open **Blocks** in the component gallery or copy the complete typed example from either Blocks view. The [workspace starter](packages/cli/starters/report.tsx) uses the same source. Sample accounts share fictional records and keep separate layouts. Agent suggestions and remote paging run locally.

## Studio motion in 2.3

Build with `npm run studio` and open `dist/index.html#motion`. The **Motion Gallery** works offline. Search for a gesture or state, choose a duration from 100 to 280 ms and replay all three modes. Try Inspect, Compare, Navigate, Confirm and Recover. Each example includes the React source and CSS used by Studio. Copy both into a React 19 app with Fjord React and CSS installed.

Choose **Try in Analytics** to use the same controls with the campaign data. Change the reporting week and channel, then open a metric to see its breakdown. Escape or Back returns focus to the card. The click rate change uses percentage points. Weekly totals are sample data. Save report stores one snapshot in this browser under `fjord-studio-report`, and Restore reapplies its filters. The gallery only simulates saves.

The timing control affects transitions and entrances. It does not shorten simulated requests. Reduced and Off show the new state without travel or stagger. System reduced motion takes priority. The report controls are example compositions built on existing Fjord APIs.

## Design a control

- [Glass designer](https://caskstack.github.io/fjord/docs/#glass-designer) lets you try the switch, slider and button against different skies. Hold **Next scene**, pull sideways and release. Adjust elasticity, shadow height and refractive index, then export CSS for an app.
- [Orb designer](https://caskstack.github.io/fjord/docs/#orb-designer) previews a 3D orb and exports React code. The [standalone lab](https://caskstack.github.io/fjord/lab/#orb-designer) lets you choose an appearance, state and size, play the audio sample and copy a JavaScript example.

## Install Fjord 2.5

**2.5.2 candidate** protects grid and dashboard edits across accounts and tabs, restores Firefox glass, and hardens assistant results, date inputs, tooltips and chart announcements. See the [upgrade notes](MIGRATION.md#coming-from-251).

**2.5.1** fixes Vue dialogs closing when a file picker is cancelled, optional form dates that blocked submission, missed period announcements, dashboards out of sync with their host, and tooltips reopening after Escape. See the [patch notes](MIGRATION.md#coming-from-250).

**2.5.0** adds a [report assistant](https://fjordui.com/studio/#assistant) to Analytics and Blocks, standalone React and Vue examples, and a liquid glass option for charts and dashboard widgets. The assistant runs on local sample data.

**2.4.0** adds [report blocks](https://fjordui.com/studio/#blocks), editable campaign dashboards and scoped grid downloads. The Workspace CLI starter includes the same typed report. See [upgrade notes](MIGRATION.md#coming-from-230).

**2.3.0** brings the [Motion Gallery](https://fjordui.com/studio/#motion) and interactive campaign reporting to Studio. The gallery and Analytics share the same components. See [upgrade notes](MIGRATION.md#coming-from-221).

**2.2.1** fixes slide cancellation, date validation, controlled Vue dialogs, live theme changes in dense charts, explicit series colours and period announcements. See the [patch notes](MIGRATION.md#coming-from-220).

**2.2.0** adds a radar chart and `PeriodSwitcher`, a glass radio group that swaps a chart between periods and announces the change once the new period is shown. The default chart palette gains dark partners so outlines, bars and labels meet WCAG 2.2 contrast on dark and glass surfaces, and forced colours keep the system palette. The glow finish now lights lines from inside, as if light passed through the glass. Every component added since 2.0 has a live example in the [component gallery](https://fjordui.com/components/). See the [migration guide](MIGRATION.md#coming-from-210).

**2.1.0** adds agent run components for React and Vue, a native CSS motion layer with exit fades and animated reorders, and micro-interactions: `HoldButton`, `SlideToConfirm` and `RollingNumber`. Charts gain a glow finish, a range brush, patterns and shorter entries. `AmbientBackground` draws in-house mesh gradient, grain and fluted glass shaders. Each docs page has a copy prompt for AI coding agents, and a generated [Claude skill](skills/fjord-ui/SKILL.md) ships with MCP. All motion stops under reduced motion and `data-fjord-motion`. See the [migration guide](MIGRATION.md#coming-from-200) for timing changes.

**2.0.0** adds two optional packages. [Workspace](packages/workspace/README.md) supplies a React application shell, a virtualized data grid with spreadsheet exports, a dashboard editor and multistep forms. Its theme utilities also work without React. [Vue](packages/vue/README.md) supplies 15 native components, including the agent run components, and a Nuxt plugin.

To try this checkout before the Pages archives update, run the following with Node 24 and Python 3. Replace `workspace` with `vue` or `nuxt` to try the other starters.

```sh
npm ci
npm run distribute
node packages/cli/fjord.mjs init workspace --local dist/npm --dir cellar
cd cellar
npm install
npm run dev
```

Open `dist/docs/index.html` from the distribution for the interactive manual. The [2.0 guide](ROADMAP-2.0.md) lists the demos and their limits.

## Earlier releases

**1.3.0** adds [Fjord Charts](packages/charts/README.md), an optional React 19 package with 14 chart types, linked inspection and CSV, SVG and PNG downloads. Explore the chart gallery in the [dashboard](https://caskstack.github.io/fjord/docs/#dashboard). The existing chart exports in Fjord React remain available.

**1.2.0** adds [Fjord MCP](packages/mcp/README.md), a [component registry](https://caskstack.github.io/fjord/registry.json) and [llms.txt](https://caskstack.github.io/fjord/llms.txt). Run `fjord mcp` from the packaged CLI or install the [standalone MCP server](https://caskstack.github.io/fjord/npm/mcp.tgz).

**Agent tooling.** Every docs and gallery component page has a "Copy prompt for AI agent" button that builds a paste-ready prompt from the reference data. An installable Claude skill is generated at [skills/fjord-ui/SKILL.md](skills/fjord-ui/SKILL.md) (also published as `skills/fjord-ui/SKILL.md` inside the MCP package `dist`): copy the folder to `~/.claude/skills/` or a project's `.claude/skills/`. It is rebuilt from `reference.js` by `npm run build`.

**1.1.1** adds an illuminated inset focus rim for glass controls. Keyboard users retain a solid outline in high contrast. Text fields can also show focus when clicked. Mouse presses are lighter than touch presses.

**1.1.0** expands [menus and dialogs](https://caskstack.github.io/fjord/docs/#GlassDropdown) from their triggers by default. Set `data-fjord-motion="reduced"` for short color fades without elastic motion. The [build metrics](https://caskstack.github.io/fjord/npm/metrics.json) list measured sizes, limits and compatibility coverage. Review the [acceptance checklist](RELEASE.md#release-acceptance-checks) before adopting this build in production.

## Downloads

See the [migration guide](MIGRATION.md) and [1.3.0 manual](https://caskstack.github.io/fjord/docs/1.3.0/). The download URLs track the current deployment. Keep your matching archives and checksums.

The [release manifest](https://caskstack.github.io/fjord/npm/release.json) lists each archive, its byte size, SHA-256 digest and npm integrity value. The `latest` tag is the intended registry channel. Use the Pages downloads below until publication.

Use Node 24. Start in a new directory for the standalone HTML example.

```sh
npx --yes --package=https://caskstack.github.io/fjord/npm/cli.tgz fjord init css
```

For an existing React 19 project, install the packages below. The CLI can scaffold a React component with `fjord init react`. It leaves dependencies and existing files alone.

```sh
npm install https://caskstack.github.io/fjord/npm/react.tgz https://caskstack.github.io/fjord/npm/css.tgz
```

Optional packages include [Charts](https://caskstack.github.io/fjord/npm/charts.tgz), [DOM](https://caskstack.github.io/fjord/npm/dom.tgz), [orbs](https://caskstack.github.io/fjord/npm/orbs.tgz) and [glass](https://caskstack.github.io/fjord/npm/glass.tgz). These URLs track the latest deployment. Save the archives and [SHA256SUMS](https://caskstack.github.io/fjord/npm/SHA256SUMS) together for reproducible builds. Run `npm run distribute` to build and verify all ten locally. See [release checks and size budgets](RELEASE.md).

[Laravel Blade and Livewire setup](integrations/laravel/README.md) · [CLI examples](packages/cli/README.md)

## Standalone JavaScript

[Open the controls lab](https://caskstack.github.io/fjord/lab/) to try native controls, a painted landscape and an audio-reactive orb without React. Preview and Install are tabs, Rendering notes is a disclosure and Audio details opens a native dialog.

```sh
npm install https://caskstack.github.io/fjord/npm/dom.tgz https://caskstack.github.io/fjord/npm/css.tgz
```

```html
<button type="button" class="fj-button" data-fj-disclosure="report">Report details</button>
<p id="report" hidden>1,200 delivered</p>
```

```js
import '@caskstack/fjord-css'
import { mountFjord } from '@caskstack/fjord-dom'

const ui = mountFjord(document)
// When unmounting, call ui.destroy()
```

The [DOM module](packages/dom/README.md) supports keyboard tabs, disclosures, action menus and native modal dialogs. The [Go example](examples/laravel-go/controls.html) and [Blade components](integrations/laravel/README.md) use the same menu behavior. It observes added controls and has no runtime dependencies. Serve its index.js directly for a browser-only import or use a bundler as above. The [34 Blade components](integrations/laravel/README.md) include matching templates for those three behaviors. The [Go controls example](examples/laravel-go/README.md) renders them at `/controls` using html/template.

Set `data-fjord-preset` on the document or a section to `light`, `dark` or `contrast`. The contrast preset defaults to a white surface. Add `data-fjord-mode="dark"` on the same element to use a black one. The [theme designer](https://caskstack.github.io/fjord/docs/#theme) exports both contrast palettes.

## Adopt shared materials

[Try a working form](https://caskstack.github.io/fjord/docs/#FjordProvider) or [design a finish](https://caskstack.github.io/fjord/docs/#glass-designer). The material API is opt-in. Existing pages can keep their current CSS, glass components and `data-fjord-glass` presets.

Set `data-fjord-material` on the page root, on a section or on a single control. The nearest material wins. Materials cover cards, form fields, choices, liquid controls, tabs, navigation, menus and disclosure panels. Scheduling, date and time pickers, tables, grids, trees, split panes, boards, dashboard widgets and charts also inherit the finish. CSS handles the finish without JavaScript in browsers with CSS scope and backdrop filtering. Test the fallback in the browsers you support.

Try the [calendar](https://caskstack.github.io/fjord/docs/#schedule), [planner](https://caskstack.github.io/fjord/docs/#planner), [workflow](https://caskstack.github.io/fjord/docs/#workflow), [composer](https://caskstack.github.io/fjord/docs/#composer) and [dashboard](https://caskstack.github.io/fjord/docs/#dashboard). Finish and Backdrop carry across views. Each demo has its own sample data. Moving an event changes only the calendar preview.

In React, use a shared `FjordProvider` or pass `material="solid"` to an individual component inside a glass workspace. Glass tables apply blur to the sticky header and leave body cells clear. Chart values are available on hover and keyboard focus. Escape dismisses the tooltip, and the data table remains available. Use `selectable` on `KanbanBoard` to make card titles toggle selection.

| Material | Default blur | Suggested use |
| --- | ---: | --- |
| `crystal` | 2px | Small controls over a quiet background |
| `glass` | 6px | Everyday actions and fields |
| `frosted` | 16px | Forms and cards over a busy backdrop |
| `elevated` | 24px | Floating panels with a deeper shadow |
| `solid` | Off | Opaque controls and important actions |

```jsx
import '@caskstack/fjord-css'
import { FjordProvider, Card, Button, TextField } from '@caskstack/fjord-react'

export function Draft() {
  return <FjordProvider theme="dark" background="aurora" material="glass">
    <Card>
      <TextField label="Subject" name="subject" />
      <Button material="solid" type="submit">Save draft</Button>
    </Card>
  </FjordProvider>
}
```

HTML and [Laravel Go templates](examples/laravel-go/README.md#standalone-controls) use the same attributes. In [Blade](integrations/laravel/README.md), use `<x-fjord::provider>` and pass `material` to individual components. Use `data-fjord-mode` for light or dark surfaces and `data-fjord-preset="contrast"` for a high-contrast region.

```html
<main data-fjord-mode="light" data-fjord-background="brand" style="--fj-brand:#008473"
      data-fjord-material="glass" data-fjord-motion="soft">
  <section class="fj-card" data-fjord-material="frosted">
    <label>Subject <input class="fj-input" name="subject"></label>
    <button class="fj-button" data-fjord-material="solid" type="button">Preview</button>
  </section>
</main>
```

### Tune a finish

Choose an ambient background with `data-fjord-background`. Aurora, Glacier, Midnight, Arctic, Fjord and Sunset use built-in palettes. Use lowercase names in markup. The `brand` option takes `--fj-brand` or the primary theme color. Apply backgrounds to containers so they remain visible behind controls.

| Property | Value |
| --- | --- |
| `--fj-glass-blur`, `--fj-glass-saturation` | CSS length and percentage |
| `--fj-glass-tint`, `--fj-glass-rim` | Surface and edge colors with alpha |
| `--fj-glass-elasticity` | Button pull from 0 to 1. Defaults to 0.78. Choose Spring for more rebound or None to disable motion. |
| `--fj-glass-elevation` | Cast shadow height from 0 to 2. At 0 only the contact shadow remains. |
| `--fj-glass-bevel` | Edge width as a fraction of the shorter side, from 0.08 to 0.45. Defaults to 0.32 with a 22 px cap. Try **Show refraction grid** in the [Glass Designer](https://caskstack.github.io/fjord/docs/#glass-designer). |
| `--fj-glass-ior` | Refractive index from 1 to 1.75. Defaults to 1.49. |
| `--fj-glass-highlight`, `--fj-glass-refraction` | Numbers from 0 to 1. Refraction needs the [optional optics renderer](packages/glass/README.md#material-optics). |
| `--fj-glass-radius`, `--fj-glass-shadow` | CSS radius and box shadow |
| `--fj-glass-speed`, `--fj-glass-ease` | Transition duration and timing function |

Overrides inherit independently of material presets. Keep custom values close to the controls they style. Choose `liquid` (default), `spring`, `soft`, `reduced` or `none` with `data-fjord-motion` for material interactions. User accessibility preferences take priority over decorative effects. Check contrast with real content in both modes, especially over images.

### Motion

`motion.css` is part of the stylesheet. It adds short CSS transitions to components that the glass morph does not move. It needs no JavaScript.

| Component | What animates |
| --- | --- |
| `Accordion`, `Collapsible` | The panel grows to its height and shrinks back. Closing content leaves the tab order at once. |
| `Tabs` | One underline moves to the selected tab. The new panel fades in. Glass tabs keep their own thumb. |
| `Switch` | The thumb slides and the track changes color. |
| `Button` | A press scales the button to 0.97. |
| `Alert`, field errors, `GlassToast` | The element fades in and settles into place when it appears. |
| `NotificationCenter`, `KanbanBoard` | A new item or card rises in. A card moved to another column counts as new. |
| `Progress` | The bar eases to a new `value`. A bar without a value stays native. |

Add `data-fj-enter` to any element to fade it in when it appears, for example the content that replaces a `Skeleton`.

Every transition uses `--fj-motion-time` (0.2s by default) and `--fj-motion-ease`. The time follows `data-fjord-motion="soft"` and `"spring"` up to 0.28s. An element with `data-fjord-motion` resets both tokens, so override them on that element or below it.

`Dialog`, `Drawer`, `Popover`, `Menu` and `CommandPalette` already expand from their trigger. They stay still on the solid material and the contrast preset. `motion.css` does not change them.

To turn the transitions off, set `data-fjord-motion="none"` or `"reduced"` on a container or on `<html>`. `prefers-reduced-motion: reduce` turns them off for the whole page. The end state then appears at once and the tabs use their original border. Browsers without `@starting-style`, `interpolate-size` or anchor positioning also show the end state at once.

### Chart motion

Charts from `@caskstack/fjord-charts` animate with their own styles, which need no stylesheet. Lines draw on, areas and points fade in, bars grow from the zero line and the gauge sweeps to its value, once when the chart mounts. Inspecting a label keeps that mark at full strength and softens the others. Hiding a series in the legend, new data and range changes ease the shared geometry. Chart timing reads `--fj-motion-time` and `--fj-motion-ease`, with the same values as a fallback.

Two props are new on `Chart`. `finish="glow"` shades bars, deepens area fills and adds a soft halo to lines, the gauge arc and the inspected mark. `brush` adds From and To range controls to area, stacked-area and sparkline charts with three or more labels. See the [Charts package](packages/charts/README.md) for the full list.

To turn chart motion off, set `data-fjord-motion="none"` or `"reduced"` on an ancestor or on `<html>`. `prefers-reduced-motion: reduce` has the same effect. The complete chart then appears at once. Forced colors, `prefers-contrast: more` and `data-fjord-preset="contrast"` show flat series colors without the glow halo. Entry uses `@scope`. A browser without it skips the entry animation and shows the finished chart.

### Interactive controls

[Edit an invitation](https://caskstack.github.io/fjord/docs/#controls) to try the five finishes with a live preview. The example keeps the draft in memory. It sends nothing and stores no data after a reload.

```jsx
import '@caskstack/fjord-css'
import { FjordProvider, Card, TextField, Stepper, RangeSlider, Slider, SplitButton } from '@caskstack/fjord-react'

export function Invitation({ save, duplicate }) {
  return <FjordProvider material="glass" background="aurora">
    <Card>
      <TextField floatingLabel label="Event title" name="title" />
      <Stepper label="Seats" name="seats" min={1} max={8} defaultValue={2} />
      <RangeSlider label="Event hours" names={['start', 'end']}
        min={9} max={22} defaultValue={[17, 20]} />
      <Slider label="Brightness" name="brightness" defaultValue={65} />
      <SplitButton label="Save" onClick={save} menuLabel="More"
        items={[{label:'Save a copy', onSelect:duplicate}]} />
    </Card>
  </FjordProvider>
}
```

Each numeric control supports `value` with `onChange` or an initial `defaultValue`. The range uses two keyboard-accessible inputs and a pair of numbers. Use the two names in the same order for form submission. The split button calls action handlers. Use a regular submit button for a native form post.

Use `floatingLabel` on a text field to keep its label visible after entry. The floating field uses a native label, and preserves help text and errors. CSS anchor positioning lets the selection highlight follow variable-width tabs and single selections. Browsers without this feature retain a static selected state.

In a glass material scope, `FjordProvider` gives pressable controls a moving highlight, directional pull and spring return. Try the [control gallery](https://caskstack.github.io/fjord/docs/#controls). Pull a tab, drag the RSVP switch, then move either end of the event range. Compact targets have less travel than a standalone button. Text entry, scrolling lists, drag handles and reading surfaces stay stationary.

Fields sit below the surface, buttons cast a short shadow and cards float higher. Switch between **Event**, **Guests** and **Art** to see a lens glide beneath the selected label. Supported browsers also refract the backdrop during travel. The effect stops when the selection settles. The [calendar](https://caskstack.github.io/fjord/docs/#schedule) uses the same lens for its view picker.

Set `data-fjord-motion="spring"` for a livelier return, `data-fjord-motion="none"` to disable the animation, or tune button travel with `--fj-glass-elasticity` from 0 to 1. For plain HTML, the optional `observeHighlights(root)` export from `@caskstack/fjord-glass` attaches the same behavior. Call the returned handle's `destroy()` method when unmounting the region. Solid surfaces and reduced motion skip tracking.

[Menus](https://caskstack.github.io/fjord/docs/#GlassDropdown) expand from the trigger or context click. Choose **Rename draft** to open a dialog, then press Escape. Panels, dialogs and [drawers](https://caskstack.github.io/fjord/docs/#Drawer) grow from the opener and fold back on dismissal. Width and height settle separately, the backdrop bends during travel and content comes into focus in sequence. A dialog without a visible opener rises in place. Soft and Spring retain CSS transitions. Reduced motion, solid surfaces and contrast mode skip the animation. Browsers without support for inert top-layer exits dismiss immediately.

### Glass fusion

In the [Glass Designer](https://caskstack.github.io/fjord/docs/#glass-designer), press **Next scene** and pull toward the arrow. The two edges join. Pull away while holding to see them separate. The connection follows the pressure spring and never receives clicks or focus.

[Toolbars](https://caskstack.github.io/fjord/docs/#Toolbar) support this automatically with adjacent buttons in a glass scope. Pass `fusion={false}` to disable it. For a custom row, use direct sibling buttons and leave a small gap.

```jsx
<div role="group" aria-label="History" data-fjord-fusion="">
  <GlassButton onClick={undo}>Undo</GlassButton>
  <GlassButton onClick={redo}>Redo</GlassButton>
</div>
```

In plain HTML, use the same group attribute, `button.fj-liquid` elements and `observeHighlights(root)` inside a glass material scope. The bridge uses the row’s `::before` pseudo-element. A nearby enabled button on the same row is required. Disabled actions, solid mode and reduced motion leave the controls separate.

### Mobile rendering

[Scheduler](https://caskstack.github.io/fjord/docs/#schedule) groups view buttons in four columns at container widths up to 32rem and two columns at 18rem or less. Add event spans its own row. Tap an event to edit its time or date without dragging. The editor scrolls within 90% of the dynamic viewport height so its actions stay reachable in landscape.

WebGL batches pointer lighting once per frame and limits supersampling to 1,048,576 pixels. Small controls still render at up to 2×. Large canvases keep at least CSS resolution subject to the existing 4096px axis limit and device pixel ratio. SVG controls reuse up to 16 recent bevel maps per document, each at most 65,536 pixels. Controls with matching geometry and refractive index keep independent light, pressure and filter state.

### Control sizing and quiet shadows

Compare buttons and fields in the [control gallery](https://caskstack.github.io/fjord/docs/#controls) and try the Write and Preview buttons in the [composer](https://caskstack.github.io/fjord/docs/#composer). Standard and glass actions share a 2.75rem minimum height (44px at a 16px root). Labels can use smaller type while editable values stay at 1rem. Multiline fields can grow, and date cells, switches and badges keep their own proportions.

Scope the following overrides to a screen or toolbar. The first increases the minimum to 48px at the default root size. The second adjusts secondary shadows on surfaces such as tokens and board controls while preserving pressure-driven shadows on primary buttons.

```css
.campaign-tools {
  --fj-control-size: 3rem;
  --fj-raised-shadow: 0 2px 6px -3px rgb(4 29 53 / 20%);
}
```

## Component catalog

The React workspace exports 87 components. Import the CSS once. See [the interactive example source](examples/catalog.jsx) for working compositions.

| Area | Components |
| --- | --- |
| Materials | FjordProvider |
| Forms | SplitButton, Slider, RangeSlider, Stepper, Button, IconButton, ButtonGroup, Field, Label, TextField, Textarea, Checkbox, RadioGroup, Switch, Select, Autocomplete, MultiSelect, RichTextEditor, FileUpload |
| Liquid glass | GlassButton, GlassButtonGroup, GlassInput, GlassSelect, GlassSlider, GlassSwitch, GlassCheckbox, GlassTextarea, GlassBadge, GlassIconButton, GlassTabs, GlassDock, GlassDropdown, GlassDialog, GlassToast, GlassSegmentedControl, GlassRadioGroup, GlassRail, GlassFloatingPanel |
| Navigation | GlassNav, FloatingToolbar, CommandPalette, CommandCenter, AppShell, Navbar, Sidebar, Breadcrumb, Tabs, Pagination, Menu, PageHeader, Toolbar, TreeView |
| Surfaces | Popover, Card, Dialog, Drawer, Accordion, Collapsible, EmptyState, Separator, SplitPane, DashboardBuilder |
| Feedback | AssistantChat, AgentRun, AgentStatus, StreamingText, Reasoning, ToolCall, ToolApproval, AgentSteps, ContextMeter, NotificationCenter, ActivityPanel, ThinkingOrb, Spinner, Skeleton, Progress, Badge, Alert, Avatar |
| Data and scheduling | KanbanBoard, VirtualGrid, Table, DataTable, Calendar, Scheduler, DatePicker, TimePicker, DateRangePicker, MetricCard, LineChart, BarChart, TrendChart, DonutChart |

Scheduler accepts local date and time strings in YYYY-MM-DD and HH:mm format. Use events and onEventsChange to persist edits in your application. The demo keeps edits in memory. DataTable filters and sorts the rows provided by the caller and uses stable row IDs for selection.

In [Schedule](https://caskstack.github.io/fjord/#workspace), choose **Day** to add an event at a specific hour. **Agenda** groups events by date. Set `defaultAgendaRange` to `7`, `30` or `'all'` and use `defaultView="agenda"` to start there.

## Campaign dashboard

[Open the dashboard](https://caskstack.github.io/fjord/docs/#dashboard) or [inspect the example](examples/docs/dashboard.jsx). Switch between 7 and 30 days of sample data. Select a trend point to compare clicks, or choose a donut segment to inspect a channel. The chart tables expose the underlying values.

- Choose **Customize** to move, widen or hide widgets. The example saves only widget layout in this browser when local storage is available. Use **Report actions** to restore hidden widgets, reset the layout or export channel totals as CSV.
- Use `CommandCenter` to show actions for the active report, page or selection. A matching context puts an action before global commands. Keep authorization checks in the app.
- Select the orb to change its appearance. The sample chat computes replies locally from the selected period. Connect `AssistantChat` to your service through `respond(message, {signal, history})`, returning a promise of plain text. Pass the abort signal through to the request to support Stop. The host app handles provider credentials, access and transcript retention.

The [Livewire](integrations/laravel/README.md) and [Laravel Go](examples/laravel-go/README.md) dashboards use the same sample totals, reporting periods, channel table and click-rate controls. Widget arrangement and chat are demonstrated in React.

### Start an application

Run either command in a parent directory. The first creates an offline HTML dashboard. The second creates a React 19 project. Both include editable sample data.

```sh
npx --yes --package=https://caskstack.github.io/fjord/npm/cli.tgz fjord init dashboard --dir my-dashboard
npx --yes --package=https://caskstack.github.io/fjord/npm/cli.tgz fjord init dashboard-react --dir my-app
```

Open `my-dashboard/index.html` directly, or run `npm install` and `npm run dev` inside `my-app`. See the [starter guide](packages/cli/README.md) for build instructions.

## Campaign workflow

[Try the workflow](https://caskstack.github.io/fjord/docs/#workflow) or [read the example](examples/docs/workflow.jsx). Use the glass switcher to move between the board and audience views. The demo keeps changes locally until reload.

- **Board** uses `KanbanBoard` with unique card and column IDs. Drag cards, choose a destination or use the arrow buttons to change priority. Pass `cards` and `onChange` to save the ordered array in your app. Each move adds an entry to `NotificationCenter`. Read status and dismissal are independent of campaign approval.
- **Audience** combines `TreeView` and `GlassRadioGroup` to filter 10,000 sample records. Drag the `SplitPane` divider, use its buttons or focus it and press the arrow keys. Enter collapses or restores the filters. The panes stack on small screens.
- **VirtualGrid** renders a window of fixed-height rows. Press Ctrl+End to jump to the last cell, Ctrl+Home to return to the first heading and Enter to sort. The full dataset stays in memory. Use single-line, noninteractive cells. For paged tables with row selection, use DataTable.

For server-side examples see [Livewire](integrations/laravel/README.md) and [Laravel Go](examples/laravel-go/README.md). These separate demos validate adjacent moves between Brief, Writing and Review and reject stale updates. They do not send a campaign.

## Campaign composer

[Try the composer](https://caskstack.github.io/fjord/docs/#composer) or [read the example](examples/docs/composer.jsx). Pick a sender and audience, format the message, attach files and preview the invitation. The demo keeps drafts in memory until reload. Downloaded JSON includes only each attachment's name, size and media type. The demo sends no messages and uploads no files.

- Give `Autocomplete` and `MultiSelect` options with unique, nonempty string values and display labels. A named MultiSelect submits one entry per selection. Use `FormData.getAll(name)` to read them.
- `RichTextEditor` loads its content on mount. It accepts plain-text paste and returns limited HTML for paragraphs, lists, bold, italic and underline. Browser editing commands can vary across browsers. Validate and sanitize HTML on the server before rendering.
- `FileUpload` supports native multipart forms. For custom transfers supply `onUpload(files, {signal, onProgress})` and handle cancellation in your transport. Check size, type and authorization on the server.
- [Blade forms](integrations/laravel/README.md) use native file inputs, datalists and multiple selects. Datalists allow free text. Validate the submitted value against your options when a match is required.

See the [accessibility audit](ACCESSIBILITY.md) for the automated checks, findings and manual test plan.

## Campaign planning and component previews

In [the playground](https://caskstack.github.io/fjord/docs/#playground), choose Button, GlassButton, GlassSwitch, TextField or ThinkingOrb. Adjust a preset, compare light and dark backgrounds, and copy the JSX. Use **Jump to** in the docs or press Ctrl+K or Command+K outside fields to search every component and tool. Set `rankMatches` on CommandPalette to put exact and prefix label matches ahead of keyword matches.

The [campaign planner](https://caskstack.github.io/fjord/docs/#planner) combines the new pickers with DataTable. Filter a date range, select campaigns, move them to a new local date and time, and undo the last move. All examples use in-memory data. Nothing gets scheduled or sent.

```tsx
import { DatePicker, TimePicker, DateRangePicker, DataTable } from '@caskstack/fjord-react'

export function Planning({ rows, onSelect }) {
  return <>
    <DateRangePicker label="Report dates" startName="from" endName="to" />
    <DatePicker label="New date" name="date" required />
    <TimePicker label="Local time" name="time" step={900} required />
    <DataTable caption="Campaigns" rows={rows}
      columns={[{key:'name', label:'Campaign'}, {key:'channel', label:'Channel', filterable:true}]}
      columnVisibility multiSort selectable selectAllMatching
      pageSize={5} pageSizeOptions={[5,10,20]} onSelectionChange={onSelect} />
  </>
}
```

Use local date strings and clock times for native inputs. Time steps are in seconds. DateRangePicker includes both endpoints and reports reversed dates. Pass `value={{start,end}}` with `onChange` for a controlled range. The [Blade and Livewire example](integrations/laravel/README.md) includes server-side validation.

DataTable searches all supplied columns, including hidden ones. Column filters compare the exact string form of raw values. Hold Shift while sorting to add another sort key. Bulk selection applies across pages to matching rows, preserving other selections. Removing rows from the supplied data removes their selections. Keep stable unique IDs and verify your own bulk action against the selected IDs.

## Try the studio

Use Node 24 and Python 3 from the project root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [Studio](http://127.0.0.1:8080/examples/) or [the component docs](http://127.0.0.1:8080/dist/docs/). The test command also compiles the libraries.

## React and Inertia

Import the stylesheet once in your app entry point. This example takes a page prop from an Inertia application. The server owns the job status.

```tsx
import '@caskstack/fjord-css'
import { Card, ThinkingOrb, type OrbState } from '@caskstack/fjord-react'

export default function Activity({ state }: { state: OrbState }) {
  return <Card glass><ThinkingOrb appearance="dots" state={state} /> {state}</Card>
}
```

Button defaults to type="button". TextField connects the label, description and validation error to its input.

## Plain JavaScript

Load packages/css/style.css, provide a host with id="activity" and use the built module.

```js
import { mountOrb } from '@caskstack/fjord-orbs'
const orb = mountOrb(document.querySelector('#activity'), { appearance: 'dots', size: 64 })
orb.update({ state: 'thinking' })
// When work completes
orb.update({ state: 'success' })
// On teardown
orb.destroy()
```

Pair the orb with visible status text. Listening and speaking accept an amplitude from 0 to 1. The studio simulates voice levels locally without requesting microphone access. Searching and composing have distinct motion treatments. Reduced motion is supported. Use data-fjord-mode="light" or "dark" on the root to override the system theme.

## Campaign workspace

Use Ctrl+K or Cmd+K in Studio to open the command palette outside text fields. Select Analytics to compare campaign channels. The charts include exact values. Drag events onto dates in month or week view, or use Edit to reschedule with touch or a keyboard.

## Review activity

[Run the browser demo](https://caskstack.github.io/fjord/#review) or [start the Laravel Go example](examples/laravel-go/README.md). Both run deterministic checks and require confirmation before approval. Neither sends email or calls an AI provider.

```tsx
import { ActivityPanel, type ActivityJob } from '@caskstack/fjord-react'

type Props = {
  job: ActivityJob | null
  run: (action: 'start' | 'cancel' | 'approve') => void
  busy: boolean
}

export function Review({ job, run, busy }: Props) {
  return <ActivityPanel job={job} busy={busy}
    onStart={() => run('start')}
    onCancel={() => run('cancel')}
    onApprove={() => run('approve')} />
}
```

Pass a null job before starting. Each snapshot contains an ID, draft revision, increasing version, state, progress from 0 to 100 and an array of result strings. The panel follows the supplied state. The caller owns transport and persistence. Omit onStart to hide the start action after approval. See [Review.tsx](examples/laravel-go/Review.tsx) for polling, cancellation and reconnect handling.

## Agent runs

`AgentRun` shows what an agent said and did as one transcript. Your application owns the run and passes `parts` in order. Each part has a stable `id` and one of six types.

| Part | Renders | Use for |
| --- | --- | --- |
| `user` | A message bubble | The request that started the run |
| `text` | `StreamingText` | The reply. Set `streaming` while more text is expected |
| `reasoning` | `Reasoning` | Model reasoning. It opens while streaming and collapses afterwards |
| `tool` | `ToolCall` | One tool invocation with its state, arguments and result |
| `steps` | `AgentSteps` | A plan with one step in progress |
| `approval` | `ToolApproval` | A decision the agent waits on before it acts |

```tsx
import { AgentRun, type AgentPart, type AgentState } from '@caskstack/fjord-react'

export function Run({ state, parts, stop, decide }: {
  state: AgentState
  parts: AgentPart[]
  stop: () => void
  decide: (id: string, approved: boolean) => void
}) {
  return <AgentRun label="Research agent" state={state} parts={parts}
    usage={{ used: 48200, limit: 200000 }} onStop={stop}
    onApprove={id => decide(id, true)} onDeny={id => decide(id, false)} />
}
```

- `state` accepts `idle`, `thinking`, `searching`, `calling`, `writing`, `waiting`, `done`, `error` or `stopped`. It sets the status line and the orb. Stop appears while the agent works and Escape also stops.
- The log follows new output. It stops following when the reader scrolls up and resumes when they return to the end.
- Each piece is also exported for use in your own layout: `AgentStatus`, `StreamingText`, `Reasoning`, `ToolCall`, `ToolApproval`, `AgentSteps` and `ContextMeter`.
- Text, reasoning, arguments and results render as plain text. Objects appear as indented JSON.
- An approval is a prompt, not a control. Enforce the decision on the server before the tool runs.
- Entrances use one short ease-out. The shimmer, spinner and entrances stop under `prefers-reduced-motion` and `data-fjord-motion="reduced"` or `"none"` on the container or on `<html>`.

### Agent runs in Vue

`@caskstack/fjord-vue` exports the same pieces as `FjordAgentRun`, `FjordAgentStatus`, `FjordStreamingText`, `FjordReasoning`, `FjordToolCall`, `FjordToolApproval`, `FjordAgentSteps` and `FjordContextMeter`. `app.use(FjordPlugin)` registers them with the other Vue components. Pass `parts` in the same shape as React. `FjordAgentRun` emits `approve` and `deny` with the part `id`. Pass `onStop` and `onRetry` as props to show the Stop and Retry buttons, as `onAlways` on `FjordToolApproval` shows Always allow.

```vue
<FjordAgentRun label="Research agent" :state="state" :parts="parts"
  :usage="{ used: 48200, limit: 200000 }" :onStop="stop"
  @approve="id => decide(id, true)" @deny="id => decide(id, false)" />
```

### Agent runs in plain HTML

`agent.css` styles hand-written markup with the same class names, `data-*` attributes and roles as the components. No script is needed except to append text, change a `data-state` value or handle clicks. See [Agent run in plain HTML](packages/css/README.md#agent-run-in-plain-html) for copyable markup for each piece and for a whole run, and the Agent run panel in the [controls lab](examples/lab/index.html) for a working page.

## Orb appearances

[Try the nine dot motions in Studio](https://caskstack.github.io/fjord/#studio). Set `appearance="dots"` in React or `appearance: 'dots'` in JavaScript. Use `working`, `searching`, `solving`, `listening`, `connecting`, `weaving`, `composing`, `breathing` or `shaping`. For existing apps, `thinking` maps to working, `idle` to breathing and `speaking` to listening. Success and error return to the shared CSS indicators.

Fjord bundles the MIT-licensed [thinking-orbs](https://libraries.dev/orbs) engine by Jakub Antalik into both packages. The canvas uses 20, 32 and 64 px presets, scales to the requested diameter, pauses offscreen and holds a still frame under reduced motion. The status label works during server rendering. Use WebGL only with the glass appearances. Omitting appearance keeps the original CSS default.

Choose `appearance="aurora"`, `"glacier"`, `"plasma"` or `"nebula"` on ThinkingOrb, or pass the same string as the appearance option to mountOrb. Each material uses CSS and preserves the text status. Success and error have shared treatments across all materials.

Studio enables 3D glass when you select a glass material. Nebula traces twelve layers of light along a refracted ray. [Bind a Web Audio analyser](packages/orbs/README.md) for local amplitude updates. Your app supplies the audio source. The lab plays a short synthesized sample on request and never asks for microphone access. The CSS version layers highlights and shading over the moving texture. For WebGL2 pass the mounted orb element to the optional renderer. It observes state, size and amplitude changes. The CSS fallback remains available when the renderer cannot start.

```js
import { mountWebGLOrb } from '@caskstack/fjord-orbs'
const gpu = mountWebGLOrb(orb.element)
// Before removing the orb
gpu.destroy()
```

## Component reference and theme designer

[Search the reference](https://caskstack.github.io/fjord/docs/) by component name, group or description. Each entry has a direct link, props and a JSX example. Use the [theme designer](https://caskstack.github.io/fjord/docs/#theme) to customize both color modes and preview a campaign card. Check the two displayed foreground and background pairs before exporting CSS. These checks cover the card and primary button text only. Verify other surfaces, especially translucent ones, in your app.

Load the downloaded CSS after Fjord’s styles. Edits survive navigation within the docs until the page reloads. Run `npm run build` to produce the standalone docs at `dist/docs/index.html` and Studio at `dist/index.html`.

## Liquid glass controls

Apply a finish to a control or a parent in HTML, Blade, Go templates or JSX. The default keeps the subtle rim. Use `clear` to let more detail through, `frosted` for stronger diffusion, or `default` to reset a nested preset.

```html
<div data-fjord-glass="clear">
  <button class="fj-liquid" type="button">Preview</button>
  <button class="fj-liquid" type="button" data-fjord-glass="frosted">Save draft</button>
</div>
```

The inherited CSS properties `--fj-glass-blur` (length), `--fj-glass-saturation` (percentage), `--fj-glass-tint` and `--fj-glass-rim` (colors) override the preset. Check text contrast against your actual background. The controls use solid surfaces in high contrast mode.

[WebGL control refraction](packages/glass/README.md) uses a readable canvas that your app paints behind the controls. Call `mountGlassControl(host, source)` on a button or a label containing a native input. Each lens uses one WebGL2 context. Use a few at a time, call `refresh()` after repainting the source and `destroy()` when removing the control. Keep CSS styling available for fallback.

[Try the interactive draft library](https://caskstack.github.io/fjord/#glass). These controls operate on live page content. Import the Fjord stylesheet once. React 19 applications can use the components directly.

```tsx
import '@caskstack/fjord-css'
import { GlassButton, GlassButtonGroup, GlassInput, GlassSelect,
  GlassSlider, GlassSwitch } from '@caskstack/fjord-react'

export function Filters() {
  return <form>
    <GlassInput type="search" name="q" aria-label="Search drafts" />
    <GlassSelect name="channel" aria-label="Channel">
      <option>Email</option><option>SMS</option>
    </GlassSelect>
    <label><GlassSwitch name="stars" /> Starred only</label>
    <GlassSlider name="spacing" aria-label="Spacing" min={8} max={32} />
    <GlassButtonGroup aria-label="View">
      <button type="submit" name="view" value="grid">Grid</button>
      <button type="submit" name="view" value="list">List</button>
    </GlassButtonGroup>
    <GlassButton type="reset">Reset</GlassButton>
  </form>
}
```

[Try the live glass toolbar](https://caskstack.github.io/fjord/docs/#GlassDropdown). Choose Actions, then Rename draft to open a dialog. Saving updates the local preview and announces the result. Use the dock to switch between component references.

| Component | Interaction |
| --- | --- |
| GlassDock | Native links use the current href to identify the active destination. |
| GlassDropdown | Actions support arrow keys, Home, End, Escape and disabled items. |
| GlassDialog | A controlled modal returns focus to its trigger on dismissal. |
| GlassToast | Notifications persist by default. An optional duration in milliseconds pauses on hover, focus or a hidden page. |

See [the Blade guide](integrations/laravel/README.md) for the matching controls, support files and Livewire setup.

For a multi-panel editor, use `GlassTabs` with a label and an array of items. Supply `defaultIndex` for an initial selection, or pass `index` and `onChange` together to control it. Arrow keys, Home and End move between available tabs. Hidden panels stay mounted so edits survive a tab change. The [Studio example](examples/liquid.jsx) keeps drafts in memory until reload.

```tsx
import { GlassTabs, GlassBadge, GlassIconButton, GlassTextarea, GlassCheckbox } from '@caskstack/fjord-react'

<GlassTabs label="Campaign" items={[
  { label: 'Status', content: <GlassBadge>Draft</GlassBadge> },
  { label: 'Compose', content: <form>
    <GlassTextarea name="body" aria-label="Message" />
    <label><GlassCheckbox name="starred" /> Star this draft</label>
    <GlassIconButton type="submit" aria-label="Add draft">＋</GlassIconButton>
  </form> },
]} />
```

[Blade and Livewire](integrations/laravel/README.md) provide fourteen glass components. The tab widget is React-only. For plain HTML or Go templates, add `class="fj-liquid"` to native controls. For switches use `<input type="checkbox" role="switch">`. For segmented buttons add `class="fj-liquid fj-liquid-group"` to the labeled group and keep `aria-pressed` in sync.

```js
import { observeLiquidGlass } from '@caskstack/fjord-glass'
// Pick an ancestor that stays mounted when Livewire replaces the controls.
const glass = observeLiquidGlass(document.body)
// On teardown
glass.destroy()
```

For one static element, use `mountLiquidGlass(element)`. Each call returns its own handle. Shared mounts release the filter when the last handle is destroyed.

React handles setup and cleanup. The browser samples the live backdrop through a rounded SVG displacement filter. A small generated map encodes only offsets for the edges. No scene image, screen capture or WebGL context is required. Use a varied background with enough text contrast, and set `data-fjord-mode` to match it. SVG filters in backdrop-filter vary by browser. The CSS layer supplies tint, highlights and blur where supported. Reduced motion disables displacement and pointer highlights. Contrast and reduced-transparency preferences switch to solid controls.

### Optional canvas renderer

```js
import { mountGlass } from '@caskstack/fjord-glass'
const glass = mountGlass(outputCanvas, paintedSourceCanvas, { highlight: 0.8 })
// On teardown
glass.destroy()
```

Set CSS dimensions on the output and layer it over a fallback image or CSS surface. The renderer refracts a snapshot of a painted canvas. Remount for a new source. It skips WebGL when transparency preferences require an opaque surface. Set motion to false to disable pointer tracking.

## Laravel Go

[Run the Inertia reference application](examples/laravel-go/README.md) to save a versioned campaign subject and compare the current edit with the saved version in a phone or wide inbox. Preview settings are local and never submit a draft.

## Offline demo and browser checks

Run `npm run studio` after `npm ci` to produce a self-contained `dist/index.html`. Open it directly in a browser. CI also uploads this file as the fjord-studio artifact.

Run `npx playwright install chromium` followed by `npm run test:browser` after building. Alternatively set CHROMIUM_PATH to an installed Chrome executable.

## Contributing

Keep CSS selectors in packages/css, DOM behavior in packages/orbs and React bindings in packages/react. Coordinate shared state changes through tests/components.mjs. Include reduced-motion behavior for new effects. Run npm test before submitting a pull request.

MIT © CaskStack


## Visual regression checks

Run `npm run test:browser` after the build. The visual suite uses the bundled stylesheet with a fixed React fixture. It compares layout rectangles and sampled screenshot colors at 375 and 1000 pixels in both modes. Inspect failures in [the visual suite](tests/browser/visual.spec.mjs) before updating the baselines. These checks cover selected components and do not compare every pixel of every page.
