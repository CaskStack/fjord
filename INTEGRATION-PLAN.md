# Fjord integration plan

Start with a single job. A campaign manager changes the reporting period, investigates a change, asks an assistant about it, approves a filter and exports the matching rows. Ship this workflow in Studio, the gallery and a starter built from the public archives. Use it to decide which effects make an action easier to discover or understand.

Versions below are proposed milestones. A checked patch item means the fix and its regression test are in the source tree. Keep design items open until the delivery checklist is complete. The nine sites are design references supplied in the brief. The initial review could not access their pages. Record the exact example reviewed, what to adapt, what to omit and why before implementing each direction. Use original Fjord assets and behavior.

## Starting point at 2.2.0

- [2.0 application roadmap](ROADMAP-2.0.md) covers Workspace, shared themes, seven Vue controls and application starters. Remote exports and grouping cover the supplied page.
- 2.1 added React and Vue agent views, interaction and motion layers, shaders and chart enhancements. The host provides agent behavior. The gallery offers individual examples.
- 2.2 added radar, period switching, dark palette partners and glow improvements. [Charts](packages/charts/src/types.ts) has 15 kinds. The [dashboard editor](packages/workspace/src/analytics.tsx) offers six chart kinds and three metrics. Date range changes remount charts.
- Workspace source, CLI starters and the Studio campaign catalog did not change between 849baca and 3ed0a0a. Shared dependencies can still change the results. The [Workspace starter](packages/cli/starters/workspace.jsx) shows one five-day area chart. The [manual](examples/docs/charts.jsx) demonstrates period switching separately.

## Nine-reference integration checklist

Each item names an observable outcome and its first target milestone.

- [ ] **[Awesmos](https://awesmos.com) · blocks and templates · 2.4 and 2.6.** Add a Blocks section for a report header, activity panel and agent review panel. Include typed fixtures, dependencies and copyable code. Compile each example in isolation against packed dependencies.
- [ ] **[Orb UI](https://orbui.dev) · AI chat and states · 2.5.** Combine the existing nine agent states, streaming, tools, approvals, steps and usage in a report assistant. Demonstrate cancellation, denial and recovery without duplicate actions.
- [ ] **[Hover](https://hover.dev) · pointer and focus feedback · 2.3.** Reveal report card actions on hover and focus within. Keep them visible on touch. Verify no layout shift and identical keyboard access.
- [ ] **[Paper Shaders](https://shaders.paper.design) · React shaders · 2.6.** Offer mesh, grain and fluted presets in a hero playground. Show glass over each background. Verify static fallback, contrast and resource cleanup. Avoid one WebGL context per card.
- [ ] **[Bencho](https://bencho.dev) · micro-interactions · 2.3.** Roll totals on period changes, show save feedback and reserve hold or slide confirmation for consequential actions. Check cancellation and single activation. Keep sound opt-in.
- [ ] **[Transitions](https://transitions.dev) · motion · 2.3.** Carry selection from summary to detail and restore focus on return. Preserve final state when transitions are interrupted, unavailable or disabled.
- [ ] **[EvilCharts](https://evilcharts.com) · visualization · 2.4.** Expose compatible chart kinds, patterns, glow and brushing in the editor. Explain unavailable choices. Keep report filtering distinct from chart zoom and verify exports against both scopes.
- [ ] **[Board UI](https://boardui.com) · dashboards · 2.4.** Connect WorkspaceShell, DashboardBuilder, metrics, charts and DataGrid. Verify layout persistence by account and report, and show which rows an export covers.
- [ ] **[Origin Kit](https://originkit.dev) · animated components · 2.3.** Add a searchable Motion Gallery with replay, timing controls, source, triggers, touch and keyboard examples, and side-by-side default, reduced and off states.

## Delivery sequence

### 2.2.1 · Correctness

Regression coverage lives in [the browser suite](tests/browser/regressions-221.spec.mjs). Run it with `npm run test:browser -- regressions-221` after building.

- [x] SlideToConfirm cancels on disable and Escape during a drag. A subsequent valid release confirms once.
- [x] SmartForm rejects impossible initial dates, accepts leap days and allows empty optional dates.
- [x] FjordDialog lets the controlling parent accept or decline Escape.
- [x] Dense sparklines repaint when scoped or system schemes change without resizing.
- [x] Explicit numeric hex colors stay fixed in dark mode in the legend and plot.
- [x] PeriodSwitcher expires superseded selection requests while supporting delayed acceptance.
- [ ] Audit other confirmation and cancellation paths, theme changes and outdated setup guidance. Capture phone and desktop baselines and compare package sizes with the prior release before publishing.

### 2.3 · Motion and interaction design

**2.3.0 release candidate.** Open `dist/index.html#motion` after `npm run studio`. [Campaign Analytics](examples/catalog.jsx) and the [Motion Gallery](examples/motion-gallery.jsx) share [report components](examples/report-motion.jsx) and [styles](examples/report-motion.css). Run `npm run test:browser -- studio-motion` to exercise the bundled workflow. The four reference domains still returned 403 during development. These examples implement the behaviors in the brief. Direct reference comparison, physical device checks, screen reader review and publication remain open.

The [Studio motion suite](tests/browser/studio-motion.spec.mjs) covers six scenarios in Chromium via `npm run test:browser` and in Firefox and WebKit via `npm run test:compat`. The [release workflow](.github/workflows/test.yml) runs both suites on pushes and pull requests. The packaged Cloudflare navigation from Motion to Analytics was verified locally. Studio grew from 504.20 to 530.92 KiB raw and from 145.67 to 153.27 KiB compressed.

- [x] Connect the same five interaction examples to Studio and the offline gallery. Include search, timing, replay, source copying, keyboard paths, simulated save errors and recovery.
- [x] Use shared CSS easing, timing and motion preferences for cards, active navigation, button loading, success, failure and confirmation. Keep status text available without animation.
- [x] Demonstrate rolling metrics with direction indicators, skeleton-to-content changes, staggered lists and detail transitions in the campaign view. Interrupt each with rapid input and verify focus and final state.
- [ ] Publish the Motion Gallery described above, grouped by inspecting, navigating, confirming and recovering. Show the existing controls alongside new compositions.

### 2.4 · Dashboards and reusable blocks

- [ ] Drive PeriodSwitcher, RollingNumber, charts, grid and CSV from the same report selection. Test rapid switches, empty results, loading, errors and recovery. Label remote page exports and keep local zoom separate.
- [ ] Extend AnalyticsDashboard without invalidating saved layouts. Gate radar on at least three labels, nonnegative values and a positive maximum. Persist layout separately from data. Support keyboard editing and restore focus on close.
- [ ] Ship the connected example in Studio, the gallery and the Workspace CLI starter. Check a clean install, matching totals and exported rows, and layout restoration after reload.
- [ ] Reuse those blocks for executive summaries, sales, customers, inventory, project and campaign management, activity feeds, reporting and account settings. Provide narrow layouts and realistic data for every example.

### 2.5 · AI workspace

- [ ] Open the assistant beside the report. Stream an explanation from deterministic fixtures through a replaceable transport. Label simulated responses clearly. Show the orb, progress, tool calls, usage and a generated report.
- [ ] Suggest a reversible filter. Apply it once on approval. Leave the report unchanged on denial, stop or error. Ignore late results, allow retry and restore focus.
- [ ] Publish standalone React and Vue examples using the same scenarios. Document the React dependency of the Workspace dashboard and the host responsibilities for authorization and execution.

### 2.6 · Effects and complete templates

- [ ] Add shader presets only where they serve a demonstrated use. Expose palette, speed, pixel ratio, static preview and copyable settings in the designer. Pause hidden effects and release GPU resources on teardown.
- [ ] Package complete report and assistant templates through the CLI. Document offline setup, framework peers and fallback behavior. Verify generated projects build without edits.
- [ ] Measure frame times, memory, GPU context count and transfer sizes on desktop and a lower-powered phone. Record device, browser and baseline. Review any budget change against [release checks](RELEASE.md).

## Definition of done for each reference

Attach evidence in the implementing PR and link it beside the relevant checklist item.

- [ ] Record the reference example, user need, design decision and acceptance scenario.
- [ ] Link the source, supported API, live application workflow and replayable gallery example.
- [ ] Document usage, limitations and fallback behavior. Compile copied examples against packed archives.
- [ ] Add automated interaction and regression checks. Test Chromium, Firefox and WebKit with phone and desktop layouts, rapid actions and live theme changes.
- [ ] Record keyboard, physical touch, screen reader, forced color, reduced motion and no-WebGL results using [the accessibility guide](ACCESSIBILITY.md).
- [ ] Compare bundle and rendering cost with the baseline. Run `npm test`, `node scripts/distribute.mjs`, `npm run test:browser` and `npm run test:compat`.
- [ ] Verify published examples, CLI starters, registry, MCP catalog, versioned docs, manifest and downloadable archive checksums. Record outstanding checks separately.
