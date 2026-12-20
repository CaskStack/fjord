# Fjord roadmap after v2.5.1

[Handoff](CLAUDE.md) · [Reference checklist and release history](INTEGRATION-PLAN.md) · [Release procedure](RELEASE.md) · [Accessibility](ACCESSIBILITY.md)

The remaining named milestone is **2.6 · Effects and complete templates**. The sequence below breaks that milestone into reviewable changes. Suggested routes, CLI names and measurement procedures are proposals. Update this document if the implementation chooses differently.

## Protect the shipped workflow

The verified production baseline is [v2.5.1](https://github.com/CaskStack/fjord/tree/v2.5.1) (`6903e2a`). [Main at eadc9a0](https://github.com/CaskStack/fjord/tree/eadc9a0) adds the Laravel-Go example dependency update to 0.4.0. The review passed 240 Node tests, 376 Chromium cases, [30 Firefox/WebKit Studio cases and three offline checks](https://github.com/CaskStack/fjord/actions/runs/50464920166/job/156379427851), 22 draft cases and [31 Blade/Livewire tests](https://github.com/CaskStack/fjord/actions/runs/50467677971/job/156378756858). Additional probes identified nine cases for 2.5.2. See the [patch checklist](INTEGRATION-PLAN.md#252-candidate).

| Try in production | Expected result on a fresh profile |
| --- | --- |
| [Studio assistant](https://fjordui.com/studio/#assistant) | The question selector receives focus, including in Firefox. Ask for the weekly comparison. The answer reports 11,360 sent, 405 higher, and Welcome series as the biggest shift. Inspect the lookup and generated table before approval. |
| Approve Email, export grid CSV, then undo | 9,520 sent and four bars. CSV has four Email rows and no SMS. Undo restores 11,360 and seven bars. The projected daily curve changes with the selection. Its daily figures are illustrative. |
| [Blocks](https://fjordui.com/studio/#blocks) and [component gallery](https://fjordui.com/components/#blocks) | Change period while awaiting approval. The stale action disappears. Select SMS and Last week for 1,865 sent across three records. Chart zoom leaves full selection downloads intact. Remote grid mode exports only the loaded page. Layouts persist by account and report. |
| [React](https://fjordui.com/assistant/react/) and [Vue](https://fjordui.com/assistant/vue/) at phone width | Smaller fixtures. Stop with Escape, retry a simulated failure, deny without changing records, approve once, undo, close and verify focus. Vue uses a native table. The editable dashboard requires React 19. |
| [Motion Gallery](https://fjordui.com/studio/#motion) and Analytics | Search, replay, change timing and compare default, reduced and off. Try rapid week changes, drill into a metric and return to its trigger. Keep actions visible on touch. |

The Studio bar finish should look like glass. Keep a narrow illuminated rim, translucent color and visible grid behind it. Reject repeated diagonal highlights, opaque chrome, invented peaks or altered heights. Compare positive, zero and negative bars, patterns, both themes, high contrast and saved widgets with **Liquid glass** enabled. Existing saved settings take precedence. See [plots](packages/charts/src/plots.tsx), [widget editor](packages/workspace/src/analytics.tsx) and [geometry tests](tests/chart-finish.mjs).

## 1. Close the research and regression gaps

The original nine checkboxes track full acceptance. A released implementation can still lack a design comparison or device evidence. For each row attach the exact example URL, date, interaction observed, user need, what was adopted or omitted and why, Fjord source and demo, and test evidence in [the integration plan](INTEGRATION-PLAN.md). If access fails, record the URL and failure. A homepage visit alone is insufficient.

| Reference | Evidence so far | Next check or work |
| --- | --- | --- |
| [Awesmos](https://awesmos.com) | Stats Band reviewed. [Blocks](examples/blocks.jsx) ships with report source. | Complete typed assistant composition and isolated compilation of copied blocks. Include dependencies and sample data. |
| [Orb UI](https://orbui.dev) | Four examples reviewed. [Shared session](examples/assistant/session.mjs) powers Studio and both demo hosts. | Carry cancellation, scoped approval and accessible progress into the packed starter. Test delayed responses, duplicate decisions and unmount. |
| [Hover](https://hover.dev) | Report cards ship. Example comparison pending. | Review a card action example. Compare pointer discovery with focus-within, touch access and layout stability in [report motion](examples/report-motion.jsx). |
| [Paper Shaders](https://shaders.paper.design) | Renderer exists. Example comparison pending. | Review mesh, grain and fluted examples before choosing hero defaults. Record readability and fallback tradeoffs for each. |
| [Bencho](https://bencho.dev) | Rolling totals and save feedback ship. Example comparison pending. | Review feedback or confirmation. Audit interrupted presses, cancellation and exactly one activation. Reserve hold or slide for consequential actions. Sound stays opt-in. |
| [Transitions](https://transitions.dev) | Summary/detail navigation ships. Example comparison pending. | Review a shared transition. Interrupt it with quick selection and back actions. Verify final content and restored focus with transitions disabled or unavailable. |
| [EvilCharts](https://evilcharts.com) | Brush and radar reviewed. Chart controls and liquid rendering ship. | Verify chart availability explanations, keyboard inspection, pattern precedence, zoom versus filtering and exports during entry. |
| [Board UI](https://boardui.com) | Marketing dashboard reviewed. Shared reports ship. | Reopen layouts across accounts, try malformed storage and verify remote page labels, export scope and assistant changes together. |
| [Origin Kit](https://originkit.dev) | [Motion Gallery](examples/motion-gallery.jsx) ships. Example comparison pending. | Review a replayable component. Check search, timing, keyboard, touch and copied source against packed peers. |

- [ ] Finish the 2.2.1 follow-up audit. Start with [the six regressions](tests/browser/regressions-221.spec.mjs), then inspect other confirmation, cancellation and live theme paths. Include the [nested tooltip Escape regression](tests/browser/layer-material.spec.mjs). Recheck setup links and installation advice against a clean checkout.
- [ ] Capture the v2.5.1 performance and visual baseline before changing the preview. Keep comparable screenshots and measurements for the final review.

## 2. Integrate effects into Studio and the designer

**Existing pieces.** [mountAmbient](packages/orbs/src/ambient.ts) supports mesh, grain and fluted, updates, status, frame counts and teardown. [AmbientBackground](packages/react/src/ambient.tsx) wraps it. The [glass designer](examples/docs/glass-designer.jsx) already offers a Sky shader selector. Reuse [fallback CSS](packages/css/ambient.css). The missing work is a usable Studio application, shared controls and reproducible settings.

- [ ] Choose a report header or hero where the effect improves hierarchy. Add a visible entry in [Studio](examples/index.html), mount through [the catalog](examples/catalog.jsx) and connect to a real report preview. Suggested anchor `#effects`. Include a way back to Analytics without losing the selection. Show a legible glass control against each preset.
- [ ] Share preset state with the designer and a replayable [gallery](examples/gallery/gallery.jsx) example. Include a painted background, three to five CSS colors, speed 0–4, pixel ratio cap above 0 through 3 (default 1.5), static preview and reset. Restore the chosen speed after leaving static mode. Show valid values when input is invalid.
- [ ] Copy working settings and example code using the public API. Check palette order and escaping, clipboard failure, manual copy and round-trip rendering in a clean consumer. Keep settings local unless explicitly saved.
- [ ] Update one mounted renderer per active preview. Use static thumbnails. Verify frame counters stop offscreen and in a hidden tab, then resume appropriately. Unmount, remount and switch presets rapidly. Check context loss, unavailable WebGL2, reduced motion, forced colors, reduced transparency and solid surfaces. No interaction may depend on a canvas.
- [ ] Extend [ambient tests](tests/browser/ambient.spec.mjs), [designer tests](tests/browser/glass-designer.spec.mjs) and Studio tests. Add new Studio specs to [the Firefox/WebKit matcher](playwright.motion.config.mjs). Verify both the bundled offline page and Cloudflare paths. Confirm fallback controls work by keyboard.

## 3. Ship complete templates through the CLI

**Existing pieces.** [CLI mode selection](packages/cli/fjord.mjs), [project generator](packages/cli/starters/project.mjs), [report source](packages/cli/starters/report.tsx), [React host](examples/assistant/assistant.jsx), [Vue host](examples/assistant/vue.js) and [transport contract](examples/assistant/README.md). Today `fjord init workspace` writes the editable report and accepts an optional Assistant component. It does not ship the assistant implementation.

- [ ] Decide whether to extend workspace or add explicit report and assistant modes. Preserve existing CLI commands and generated projects. Document the chosen syntax in [CLI help](packages/cli/README.md), the root README and Studio copy panels. Keep Workspace on React 19. A Vue 3.5 assistant uses its own table and agent components.
- [ ] Generate every imported file, scoped style, typed fixture and peer declaration. Reuse the same report, local transport and assistant logic across Studio, gallery and generated apps. Include a working default entry and clear simulation label. Avoid repository-relative imports outside the generated project. Include files in the packed CLI and inspect the resulting archive.
- [ ] Preserve no-overwrite behavior, default Pages URLs, `--local` archive resolution and exact-version `--npm` behavior. The CLI does not publish, fetch or install on its own. Document cached framework and build dependencies needed for a fully offline install. Test missing archives, conflicting flags and occupied destinations.
- [ ] Generate in empty directories using the packed binary. Install, type-check and build without manual edits. Run one workflow end to end from the resulting build, including CSV scope and undo. Exercise denial, stop, retry, old requests and invalid tool results. Compare to Studio. Keep server authorization, credentials, execution and durable idempotency with the host.
- [ ] Extend [starter](tests/starter.mjs), [workspace CLI](tests/workspace-cli.mjs), [registry](scripts/registry.mjs) and [packed consumer](scripts/release-check.mjs) checks. Include copy/paste compilation. Check the generated catalog, manual, skill and MCP examples against the same public packages.

## 4. Measure and review

Use the same fixture, viewport, device, browser version and motion settings for v2.5.1 and the candidate. Record an actual lower-powered phone and desktop separately. Keep emulation clearly labeled.

- [ ] Capture raw, gzip and downloaded bytes per entry from `dist/npm/metrics.json` and network tools. Baseline Studio 663.27 / 193.91 KiB, Docs 761.28 / 229.12, CLI archive 63.32 KiB. Check [budgets](RELEASE.md#performance-budgets) before adding dependencies. Explain any increase and investigate splitting optional assets before revising limits.
- [ ] For a repeatable trial, warm up, record 30 seconds of idle preview, 30 seconds switching presets and interacting with the report, then ten mount/unmount cycles. Record median and p95 frame intervals, peak and settled memory, active WebGL contexts and frames while hidden. Repeat on both devices. Note unsupported metrics. Investigate persistent growth, orphaned contexts and regressions against baseline.
- [ ] Follow [manual accessibility checks](ACCESSIBILITY.md) for keyboard, physical touch, screen readers, zoom, voice input and contrast. Test focus during rapid changes, readable static states and announcements on stop, error and approval. Record OS, browser, device, assistive technology and findings. Automated axe results cover only part of this work.
- [ ] Record downstream application trials, physical devices and assistive technology as outstanding until tested. Keep reproducible failure steps and a regression for every correction.

## Decisions to track separately

- [ ] The [Cloudflare notes](cloudflare/README.md) call for moving future package defaults from Pages to fjordui.com. Decide timing separately. Inventory URLs in the CLI, starter manifests, generated MCP catalog, installation docs and tests. Compare manifest versions, redirects, checksums and clean installs on both hosts before changing defaults. Keep historical archives usable and the independent CaskStack MCP endpoint working.
- [ ] Review dependency alerts on the current default branch and the GitHub Actions Node 20 deprecation warnings seen in the 2.5 runs. Verify maintained action versions, Node 24 support and equivalent CI coverage in a separate maintenance change.
- [ ] If server-backed reports are requested, specify how full-dataset exports, pagination, authorization and audit logging work before changing the current page-only contract. If a live provider is requested, start with the existing transport and preserve the offline simulation.

## Monday review

Review the candidate branch from a clean checkout. Compare to both its actual base and the shipped tag. Read changes to assertions, budgets, workflows, generated inputs and dependencies alongside the implementation.

```sh
git status -sb
git log --oneline v2.5.1..HEAD
git diff --stat v2.5.1...HEAD
git diff --check v2.5.1...HEAD
git diff v2.5.1...HEAD -- .github/workflows scripts/release-check.mjs playwright.motion.config.mjs
npm ci
npm test
node scripts/distribute.mjs
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:compat
node cloudflare/build.mjs
```

For a focused pass after building, run `npm run test:browser -- studio-assistant studio-blocks studio-motion ambient glass-designer layer-material`. For GitHub Actions, use `gh run list --commit "$(git rev-parse HEAD)"`, then `gh run view RUN_ID --json headSha,conclusion,jobs` with the returned run ID. Verify the exact SHA. Inspect failures, retries and skipped steps. Components runs full Chromium, a selected Studio suite in Firefox and WebKit, offline checks in all three engines, and Laravel-Go. Check Blade and Livewire separately. Record any browser download restrictions and use CI for missing engines.

| Evidence to attach | Candidate result |
| --- | --- |
| Base, head, comparison URL, intended behavior | Pending |
| Studio, gallery, designer and generated app walkthroughs | Pending |
| Reference examples and adaptation decisions | Pending |
| Failing regression before fix and passing result after | Pending |
| CI URLs, counts by suite, warnings and skips | Pending |
| Desktop and phone measurements, screenshots, accessibility | Pending |
| Archive install, copied source, public API and export checks | Pending |
| Known limitations, deferred work, rollback owner and steps | Pending |

## Release and recovery

1. When a release is requested, align all ten packages, peer pins, lockfile, CLI examples, skill links, migration guide and manual version. Rebuild the previous release manual from its tag in a separate checkout. Archive it under `examples/docs/archive/<previous-version>.html.gz` and add it to [the Studio archive list](scripts/studio.mjs). Preserve older URLs. Follow [release acceptance](RELEASE.md#release-acceptance-checks).
2. Rebuild and check archives, checksums, registry, CLI, MCP and versioned docs. Use [the earlier chart plan](CHARTS-PLAN.md), [MCP plan](MCP-PLAN.md) and [application guide](ROADMAP-2.0.md) as historical regression guides. Their old package counts and milestones are historical. Keep MCP out of browser bundles. Check private connector refresh separately when applicable.
3. On authorized release, merge the reviewed SHA, verify the annotated tag resolves to it and monitor main, tag and Pages checks. Confirm the [Workers Builds](cloudflare/README.md) production check. The GitHub Cloudflare job can succeed with deployment steps skipped when secrets are absent. Check its steps before attributing a deploy. Avoid duplicate deployments.
4. Run `node cloudflare/check.mjs` against production. Verify the expected version at [/npm/release.json](https://fjordui.com/npm/release.json) and [/registry.json](https://fjordui.com/registry.json), the versioned manual, archive digests and live behavior from the first table. Compare live Studio bytes to `cloudflare/dist/public/studio/index.html`. Record results in the integration plan. npm and Packagist publication are separate decisions.
5. If production breaks, record failing URLs, deployed SHA and reproduction. Follow [Cloudflare recovery](cloudflare/README.md) for an authorized rollback to the last working Worker. Recheck site and downloads. Revert the offending changes through review, preserve published tags and ship corrections under a new version.

Beyond 2.6, reassess unresolved evidence, performance findings and downstream feedback before proposing another milestone. Live model integration, full Vue Workspace parity, server-wide exports and registry publication are separate scope decisions.
