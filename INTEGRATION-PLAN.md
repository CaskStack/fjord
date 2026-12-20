# Fjord integration plan

Start with a single job. A campaign manager changes the reporting period, investigates a change, asks an assistant about it, approves a filter and exports the matching rows. Ship this workflow in Studio, the gallery and a starter built from the public archives. Use it to decide which effects make an action easier to discover or understand.

Versions through 2.5.1 are released. [The remaining roadmap](ROADMAP.md) expands the proposed 2.6 milestone and tracks unfinished acceptance work. A checked patch item means the fix and its regression test are in the source tree. Keep design items open until the delivery checklist is complete. The nine sites are design references supplied in the brief. The initial review could not access their pages. Record the exact example reviewed, what to adapt, what to omit and why before implementing each direction. Use original Fjord assets and behavior.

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

**2.3.0 released.** Open `dist/index.html#motion` after `npm run studio`. [Campaign Analytics](examples/catalog.jsx) and the [Motion Gallery](examples/motion-gallery.jsx) share [report components](examples/report-motion.jsx) and [styles](examples/report-motion.css). Run `npm run test:browser -- studio-motion` to exercise the bundled workflow. The four reference domains still returned 403 during development. These examples implement the behaviors in the brief. Direct reference comparison, physical device checks and screen reader review remain open.

The [Studio motion suite](tests/browser/studio-motion.spec.mjs) covers six scenarios in Chromium via `npm run test:browser` and in Firefox and WebKit via `npm run test:compat`. The [release workflow](.github/workflows/test.yml) runs both suites on pushes and pull requests. The packaged Cloudflare navigation from Motion to Analytics was verified locally. Studio grew from 504.20 to 530.92 KiB raw and from 145.67 to 153.27 KiB compressed.

- [x] Connect the same five interaction examples to Studio and the offline gallery. Include search, timing, replay, source copying, keyboard paths, simulated save errors and recovery.
- [x] Use shared CSS easing, timing and motion preferences for cards, active navigation, button loading, success, failure and confirmation. Keep status text available without animation.
- [x] Demonstrate rolling metrics with direction indicators, skeleton-to-content changes, staggered lists and detail transitions in the campaign view. Interrupt each with rapid input and verify focus and final state.
- [x] Publish the Motion Gallery described above, grouped by inspecting, navigating, confirming and recovering. Show the existing controls alongside new compositions.

### 2.4 · Dashboards and reusable blocks

**2.4.0 release.** Run `npm run studio`. Open `dist/index.html#workspace` and select **Analytics**, or open **Blocks** at `dist/index.html#blocks` or `dist/components/index.html#blocks`. Campaign Analytics and Blocks share the same editable [report body and sample campaigns](packages/cli/starters/report.tsx). The [gallery and Studio](examples/blocks.jsx) embed that file verbatim. The CLI writes it with `fjord init workspace`.

- [x] Drive PeriodSwitcher, RollingNumber, charts, grid and CSV from the same period and group. Test rapid switches, empty results, loading, errors and recovery. Label simulated remote page exports and keep plot zoom separate.
- [x] Extend [AnalyticsDashboard](packages/workspace/src/analytics.tsx) without invalidating version 1 layouts. Use the chart renderer’s data checks for 15 kinds, including radar. Keep the widget editable when a narrower selection is incompatible. Restore keyboard focus after editing.
- [x] Connect Studio, gallery and Workspace CLI starter. Verify a clean local archive install, matching totals, exported records and layout restoration after reload.
- [x] Reuse the header, review and activity blocks across campaign, executive summary, sales, customer, inventory and project reports. Include an activity log and workspace settings. Exercise the navigation at 360 px.

**Reference review after implementation.** All nine public homepages were reachable. The following comparisons used rendered previews of the four examples relevant to 2.4. Orb UI is reviewed below. Five sites still need example-level review.

- [Awesmos · Stats Band](https://awesmos.com/blocks/stats-band/) combines four count-up figures with rising photo columns and small charts. Keep the figures tied to explicit period changes in Fjord. Omit the photo animation and live ticker so a fixed reporting period never appears to change on its own. Check that last week's SMS total settles at 1,865 with reduced motion.
- [BoardUI · Marketing](https://www.boardui.com/templates/marketing) groups KPI cards, channel comparisons and campaign records within a sidebar workspace. Its charts offer individual date selectors. Keep one reporting period across Fjord’s cards, plots and records so the export can be reconciled against the header. Verify that changing accounts restores the right layout.
- [EvilCharts · Brush](https://evilcharts.com/docs/recharts/ui/brush) shows the full series in a miniature strip beneath a draggable window. Fjord uses two labeled keyboard controls for the visible range. Keep the chart CSV at three SMS campaigns after narrowing the plot. A miniature overview could help with longer series, but adds little for a report with seven campaigns.
- [EvilCharts · Radar Chart](https://evilcharts.com/docs/recharts/radar-chart/static) compares filled series on shared axes and offers line and glow variants. Keep optional glow and the existing Fjord renderer. Disable radar for fewer than three categories, negative data or a zero maximum. Preserve the saved widget when the filter changes.

Review suggestions and remote pages use local fixtures. Version 2.5 added the streaming assistant.

**Verification.** Run `npm run test:browser -- studio-blocks` after building. The [browser scenarios](tests/browser/studio-blocks.spec.mjs) cover the application, gallery, mobile navigation, download contents and source parity. [Node regressions](tests/workspace-analytics.mjs) cover invalid ranges, data and layout preservation. The [registry rehearsal](scripts/registry.mjs) builds the generated workspace after a clean install and the [release checks](scripts/release-check.mjs) type-check its source against packed declarations. A separate Vite build of the local starter showed 1,865 messages for SMS last week and exported exactly 625, 900 and 340 messages. The saved radar widget returned after reload.

Studio measured 645.16 KiB raw and 187.86 KiB gzipped, up from 530.92 and 153.27. See [budgets](RELEASE.md). The [GitHub Actions run for 8dc216a](https://github.com/CaskStack/fjord/actions/runs/50437995682) passed the full 366-test Chromium suite, three-engine offline compatibility checks, 22 Firefox and WebKit Studio scenarios and the Laravel/Go job. [Blade and Livewire](https://github.com/CaskStack/fjord/actions/runs/50437995690) passed separately. GitHub hosted the browser runs because local Firefox and WebKit downloads returned HTTP 403.

The 2.4 release aligned all ten packages and internal peers at 2.4.0. The [2.3.0 manual](examples/docs/archive/2.3.0.html.gz) was rebuilt from tag v2.3.0. Local verification passed 233 Node tests, the packed installation and TypeScript checks, archive checksums and the Cloudflare build. Physical device checks, assistive technology review, rendering measurements and publication remain open.

### 2.5 · AI workspace

- [x] Open the assistant beside the report. Stream an explanation from deterministic fixtures through a replaceable transport. Label simulated responses clearly. Show the orb, progress, tool calls, usage and a generated report.
- [x] Suggest a reversible filter. Apply it once on approval. Leave the report unchanged on denial, stop or error. Ignore late results, allow retry and restore focus.
- [x] Build standalone React and Vue examples using the same scenarios. Document the React dependency of the Workspace dashboard and the host responsibilities for authorization and execution.

**2.5.0 released.** All ten packages and internal peers target 2.5.0. The [2.4.0 manual](examples/docs/archive/2.4.0.html.gz) is preserved from 67ffd94. Open `dist/index.html#assistant` or choose **Ask report assistant** in [Blocks](examples/blocks.jsx). Review [the example and transport contract](examples/assistant/README.md). [Session tests](tests/report-assistant.mjs) exercise late events and repeated decisions. [Browser tests](tests/browser/studio-assistant.spec.mjs) compare approved results to campaign exports, change periods during approval and retry on phone layouts. Run `npm run test:browser -- studio-assistant` after building.

**Orb UI review.** Four rendered examples informed the implementation.

- [Agent Steps](https://orbui.dev/components/agent-steps) marks completed, current and pending steps. Fjord shows lookup, calculation and writing so the report owner can see where a failure occurred.
- [Tool Call](https://orbui.dev/components/tool-call) keeps details in expandable rows. Open the report lookup to compare its arguments and totals with the table before approving.
- [Dot Agent](https://orbui.dev/components/dot-agent) maps activity to particle motion. Fjord reuses its orb with a text status for each run state so progress remains legible without WebGL.
- [Streaming Text](https://orbui.dev/components/streaming-text) reveals new tokens progressively. Fjord streams short phrases through its existing transcript and discards late responses after stop or a scope change.

**Charts.** The [plot renderer](packages/charts/src/plots.tsx) adds translucent bars with a narrow rim, plus bounded curves through the measured samples. Campaign Analytics allocates illustrative daily clicks by channel and week while preserving the weekly total. Existing layouts can opt in via **Edit → Liquid glass**.

**Release verification.** The versioned build passed 239 Node tests, offline installs, packed starter checks, all ten package checks and local Cloudflare preparation. Studio measures 663.27 KiB raw and 193.91 compressed. The [first Actions run](https://github.com/CaskStack/fjord/actions/runs/50445136238) passed offline smoke checks on all three engines and caught a Firefox focus issue. The `#assistant` fragment now targets the question selector directly. The regression test verifies the target and keyboard focus before asking a question.

The [Firefox fix run](https://github.com/CaskStack/fjord/actions/runs/50445496881) passed 372 Chromium tests, 30 Firefox and WebKit Studio tests, and all three offline checks. An intermittent Chromium failure in the first run also exposed a tooltip reopening after Escape. The [nested dialog regression](tests/browser/layer-material.spec.mjs) reproduces a late pointer event during dismissal. Only the trigger can reopen the tooltip.

**Production verification.** [Release CI](https://github.com/CaskStack/fjord/actions/runs/50446547538), [main](https://github.com/CaskStack/fjord/actions/runs/50448278388) and [v2.5.0](https://github.com/CaskStack/fjord/actions/runs/50448279025) passed at `942b23e`. [Workers Builds](https://github.com/CaskStack/fjord/runs/155660345480) deployed it. The separate GitHub Cloudflare job skipped its deploy steps. Production checks verified ten archives, nine MCP tools and 122 components. The live Studio build matched the release bytes. Five browser checks covered the [assistant](https://fjordui.com/studio/#assistant), gallery Blocks, both standalone phone hosts and glass rendering. Physical device, assistive technology and downstream review remain open.

### 2.6 · Effects and complete templates

Follow the [implementation sequence and evidence checklist](ROADMAP.md). Begin with the five pending design comparisons and baseline measurements. Reuse the existing shader renderer and optional assistant slot. The nine reference checkboxes stay open until the shared definition of done is met.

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

### 2.5.1 released

The [patch](MIGRATION.md#coming-from-250) shipped five interaction fixes and archived the 2.5.0 manual. Production checks verified ten package archives, 122 components and nine MCP tools. Main subsequently updated go.laravel.com to 0.4.0.

### 2.5.2 candidate

Track the nine follow-up cases separately from the 2.6 effects and assistant CLI work.

[Cross-browser cases](tests/browser/regressions-252.spec.mjs) run in Chromium, Firefox and WebKit. [Session tests](tests/report-assistant.mjs) also exercise malformed streams and retry.

- [x] 1. Reset grid edits and filters across storage keys with overlapping IDs.
- [x] 2. Refuse stale widget saves and removals, including reused titles and concurrent content edits.
- [x] 3. Propagate cross-tab deletion and reset. Check storage before writing a stale list.
- [x] 4. Restore Firefox glass and honor reduced transparency, contrast and solid materials.
- [x] 5. Notify the current host callback once per same-window change.
- [x] 6. Keep the report mounted when an assistant response is malformed.
- [x] 7. Announce a repeated period after an external reset.
- [x] 8. Reopen a keyboard-dismissed tooltip on the first intentional hover.
- [x] 9. Normalize out-of-range dates in required and optional inputs.

The root, Laravel-Go example and generated starter use esbuild 0.28.2 as their minimum. The [2.5.1 manual](examples/docs/archive/2.5.1.html.gz) remains available. Run [release checks](RELEASE.md) on the candidate SHA before merging. Production verification remains a separate release step.
