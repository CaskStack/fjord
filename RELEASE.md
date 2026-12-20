# Preparing a Fjord release

The GitHub Pages distributions and registry releases have separate lifecycles. The checks below build and inspect local artifacts. They do not publish to npm or Packagist.

## Verify a release

Use a clean checkout, Node 24, npm, Python 3 and tar. Run these commands at the repository root.

```sh
npm ci
npm test
npm run distribute
npm run test:browser
```

The distribution step packs all ten workspaces into `dist/npm` and writes `SHA256SUMS`. To repeat verification against the existing build, run `npm run check:release`. The check fails on missing artifacts, checksum or version mismatches, unexpected dependencies, broken public imports and budget overruns. It unpacks the archives into a temporary consumer project with the React peer and TypeScript types. It also scaffolds both dashboard starters and compares the CLI stylesheet against the bundled CSS package.

Use a local Chromium installation through `CHROMIUM_PATH` if Playwright has no managed browser. Review the Laravel Go tests and browser job on the same commit. For Blade, run the following commands with PHP 8.3 or later and Composer in `integrations/laravel`.

```sh
composer install
composer release:check
```

That check validates Composer metadata, runs the PHP tests and inspects the generated distribution archive. See [the Laravel guide](integrations/laravel/README.md) for package setup.

## Rehearse registry distribution

The distribution command runs an offline npm publish dry run on each packed tarball. It checks the public `latest` channel, package and lockfile identity, repository directory, README, license and integrity. In a fresh directory it installs the ten archives with the locked React and Vue dependency trees, repeats the install from the generated lockfile with `npm ci`, then bundles the React dashboard. It writes `dist/npm/release.json` with SHA-256 and npm SHA-512 integrity values. Run `npm run check:registry` to repeat the rehearsal and compare the manifest without replacing it.

GitHub Actions retains the ten archives, checksums and manifest in the **fjord-npm** artifact for the run attempt. The Blade workflow runs Composer's archive checks and retains **fjord-blade** separately. Download these artifacts before they expire. The Pages URLs always serve the current deployment.

Before public distribution, confirm scope ownership, available versions, publisher access and an explicit release decision. Publish the tested archives with the public `latest` channel, keeping the CLI last. Verify the exact versions and integrity values against the manifest before using `fjord init dashboard-react --npm`. An offline rehearsal cannot establish registry availability or permissions. Packagist registration requires a separately versioned Laravel source.

## Performance budgets

All limits are in KiB (1,024 bytes). Archive limits apply to the complete npm tarball, including declarations and documentation. Browser limits measure the minified ESM entry or bundled stylesheet with esbuild and gzip level 9. React is a consumer-provided peer and is excluded from the React entry. The page limits apply to each complete downloadable HTML file, including its embedded assets.

| Artifact | Archive | Raw | Gzip |
| --- | ---: | ---: | ---: |
| CSS | 43.5 | 135.5 | 25.75 |
| React | 134.5 | 165 | 56.5 |
| Charts | 27 | 39 | 14.5 |
| Orbs | 25.25 | 36 | 15 |
| Glass | 22.5 | 30.5 | 11.25 |
| Workspace | 36 | 65 | 21 |
| Vue | 14 | 14 | 6 |
| CLI | 64 | — | — |
| MCP | 60.25 | — | — |
| DOM | 10.75 | 13.5 | 5.75 |
| Studio | — | 668 | 196 |
| Documentation | — | 765 | 231 |
| Lab | — | 226 | 58.5 |

Version 2.5.2 archives the 2.5.1 manual from main at eadc9a0. The [browser cases](tests/browser/regressions-252.spec.mjs) exercise all nine findings. Explicit opaque styles for browsers requesting reduced transparency let Firefox render glass when it does not recognize the preference. The additional rules bring the CSS archive to 43.31 KiB and the minified stylesheet to 135.12 KiB. The embedded CSS brings Docs to 764.46 KiB and Lab to 225.80 KiB. Only these four limits changed. All gzip limits stand.

Version 2.5.1 fixes five interaction issues covered by [browser regressions](tests/browser/regressions-251.spec.mjs) and the [layer tests](tests/browser/layer-material.spec.mjs). A tooltip dismissed with Escape stays hidden until the user asks for it again. React measures 134.22 KiB packed and 164.62 raw, so its limits rise to 134.5 and 165. The 2.5.0 manual is archived from commit 942b23e.

Version 2.5.0 archives the 2.4.0 manual from 67ffd94. The build includes the local assistant and glass chart rendering. Studio measures 663.27 KiB raw and 193.91 compressed, up from 645.16 and 187.86. Charts measures 26.40 KiB packed, 37.73 raw and 13.97 compressed, up from 25.49, 35.75 and 13.36. The manual includes the updated widget editor and renderer at 761.28 raw and 229.12 compressed. Standalone examples load separately.

Version 2.4.0 archives the 2.3.0 manual from bd60c8a. The workspace adds DashboardBuilder, chart rendering, DataGrid, spreadsheet exports and the copyable report source to the offline Studio. Allow 650 KiB raw and 190 compressed, up from 535 and 155. The CLI packs the same TSX, raising its archive allowance from 60.5 to 64 KiB. The embedded dashboard editor raises the manual limits from 758 and 228 to 761 and 230 KiB. Check the starter with the packed peers in the clean registry test and type-check its TSX against the archived declarations.

Version 2.3.0 archives the 2.2.1 manual from a18f692. Studio embeds the interactive Motion Gallery, the shared campaign controls and their copyable JSX and CSS in the offline HTML. This raises the raw Studio allowance from 505 to 535 KiB. The compressed limit remains 155 KiB. No package budgets change.

Version 2.2.1 fixes six interaction, validation and chart issues covered by [browser regressions](tests/browser/regressions-221.spec.mjs). The 2.2.0 manual is archived from commit 3ed0a0a. Package size limits remain unchanged.

Version 2.2.0 adds the radar chart, `PeriodSwitcher`, dark-scheme chart colours and the lit glow finish. They bring Charts to 24.93 KiB packed, 35.35 KiB raw and 13.21 KiB compressed, which includes a dark-scheme partner for each default series colour. Their registry entries bring the CLI to 59.84 KiB and MCP to 59.57 KiB, and the gallery and reference bring Docs to 755.63 KiB raw and 227.20 KiB compressed. The table raises those limits. No runtime dependencies were added. The 2.1.0 manual is archived, rebuilt from tag v2.1.0.

Version 2.1.0 adds agent run components, the CSS motion layer, micro-interactions, chart motion and patterns, ambient shaders and the generated Claude skill. CSS measures 42.84 KiB packed, 133.64 KiB raw and 25.60 KiB compressed. React bundles the shader renderer and measures 133.77 KiB packed, 164.22 KiB raw and 56.30 KiB compressed. The orbs archive measures 24.86 KiB, the CLI 59.40 KiB and MCP 58.64 KiB, which includes the skill. Docs, Studio and Lab embed the new demos and copy prompts. The table raises those limits. No runtime dependencies were added. Three declaration fingerprints changed, all additive: the React and orbs indexes and the shared orbs WebGL helpers. The 2.0.0 manual is archived, rebuilt from tag v2.0.0.

Version 2.0.0 budgets Workspace and Vue separately with framework and Fjord peers external. The manual embeds application demos and a token editor. The CLI contains three new starters and MCP includes the expanded catalog. The React entry retains its existing limits.

Version 1.3.0 includes the optional Charts archive and embeds the interactive gallery in the standalone manual. The manual budget includes the gallery and all fourteen renderers. The core React budget stays unchanged.

Version 1.2.0 embeds the MCP registry and server in the CLI for offline use. Rebuild the private Worker from the same commit after the package checks pass. See [MCP-PLAN.md](MCP-PLAN.md).

Version 1.1.0 shares surface motion between DOM and React. The first measured browser builds were 12.94 KiB and 137.26 KiB raw respectively, with 5.51 KiB and 46.84 KiB compressed. The DOM archive includes the motion module. CSS measures 110.21 KiB raw and 21.09 KiB compressed. Docs and Lab embed the new behavior. The table adjusts these limits. No runtime dependencies were added. The archived 1.0.4 manual keeps its prior defaults.

Version 1.0.4 defaults to Liquid motion. Reduced keeps 120 ms color transitions, while None switches immediately. CSS measures 30.07 KiB packed and 109.57 KiB raw. Only the packed and raw CSS limits changed. The previous 1.0.3 manual remains available.

Version 1.0.3 adds opt-in Liquid motion and two preview selectors. CSS and Glass measure 108.83 and 30.16 KiB raw. Their compressed limits remain unchanged. The Glass and CLI archives measure 22.23 and 27.15 KiB. The embedded controls bring Docs and Lab to 592.92 and 186.93 KiB raw. The table adjusts these six limits. The 1.0.2 manual is archived unchanged.

Version 1.0.2 adds a moving transparent window, directional reflections and a cached spherical displacement map. CSS measures 107.34 KiB raw and 20.55 KiB compressed. Glass measures 29.83 KiB raw and 11.01 KiB compressed. The table reflects the increased CSS and Glass limits, the CLI archive with embedded CSS, and raw Docs and Lab sizes. The 1.0.1 manual is archived alongside 1.0.0.

Version 1.0.1 adds a double rim and directional reflections to glass controls. Switch and slider thumbs reveal more of the track. Shared CSS variables keep the extra cost to 738 raw bytes and 217 compressed bytes. CSS measures 104.53 KiB raw and 19.76 KiB compressed. The CLI embeds the stylesheet and measures 26.07 KiB packed. Only these three limits changed. The archived 1.0.0 manual was built from tag v1.0.0 and compressed with `gzip -n -9` to preserve the original release link.

Sprint 30 prepares 1.0.0-rc.1. Sharing React and JSX runtime imports reduces the minified React entry from 137,203 to 133,249 bytes. React remains a peer. The UTF-8 manual includes the enlarged-text navigation changes and measures 600,931 bytes, down from 601,993. All limits and public declarations remain unchanged. Run the [keyboard and text resizing checks](ACCESSIBILITY.md) alongside the existing audit.

Sprint 29 prepares 1.0.0-rc.0. All size limits remain unchanged. [Build metrics](https://caskstack.github.io/fjord/npm/metrics.json) records bytes and limits for each measured artifact, the API baseline counts and initial grid rendering. The React entry and manual are close to their raw ceilings. Inspect their bundle contents before adding features.

Sprint 28 ships as 0.28.0-beta.0. Package documentation and public beta metadata bring CSS to 28.19 KiB packed and Glass to 21.51 KiB packed. Only those two archive limits increased. The browser entries and their budgets are unchanged.

Sprint 27 ships as 0.27.0-beta.0. In the Chromium mobile fixture, 24 matching controls encode one bevel map instead of 24. A synchronous burst of 30 pointer samples triggers one lighting draw. At 390 × 844 CSS pixels and 3× device scale the WebGL buffer drops from 1,316,640 to 1,048,176 pixels. These are workload counts. Physical device timing and energy use remain unmeasured.

The responsive scheduler and renderer changes bring CSS to 103.81 KiB raw and 19.55 KiB compressed and Glass to 29.40 KiB raw and 10.88 KiB compressed. The CLI archive measures 25.57 KiB and Lab measures 181.16 KiB raw. The table raises those six limits. Reproduce with `npm test`, `npm run test:browser -- mobile27` and `node scripts/distribute.mjs`.

Sprint 26 ships as 0.26.0-beta.0. Shared control dimensions, field typography and secondary shadows bring CSS to 102.90 KiB raw and 19.40 KiB compressed. The embedded stylesheet brings Docs to 587.44 KiB and Lab to 179.82 KiB raw. Cancelled presses now clear immediately when a browser takes over scrolling. Only those three raw limits increased. Archive and compressed limits are unchanged.

Sprint 25 ships as 0.25.0-beta.0. Shared edge width, individual corner radii and directional lighting bring Glass to 28.96 KiB raw and 10.71 KiB compressed. The archive includes the revised optics guide and measures 21.06 KiB. The documentation with the interactive refraction grid measures 586.47 KiB raw. Only the Glass archive and documentation raw limits increased. No runtime dependencies were added.

Sprint 24 ships as 0.24.0-beta.0. Pressure-driven button fusion and softer, independent reflections bring CSS to 101.94 KiB raw and 19.26 KiB compressed. The CLI embeds the styles at 25.29 KiB packed. Glass measures 28.45 KiB raw and 10.46 KiB compressed, including the curved connection and its cleanup. React bundles the interaction at 133.48 KiB raw and 45.08 KiB compressed. The documentation and lab measure 585.44 and 178.31 KiB raw. The table includes the revised limits. No runtime dependencies were added.

Sprint 23 ships as 0.23.0-beta.0. Overlay transitions bring CSS to 100.99 KiB raw and 19.08 KiB compressed. The CLI embeds the stylesheet and packs to 25.11 KiB. The documentation and lab include the styles at 580.74 and 175.34 KiB raw respectively. Their limits and the CSS and CLI limits reflect those changes. React measures 131.42 KiB raw and 44.23 KiB compressed within its existing budget. No runtime dependencies were added.

Sprint 22 ships as 0.22.0-beta.0. The new depth styles and selection lenses bring CSS to 99.16 KiB raw and 18.66 KiB compressed. The CLI archive includes that stylesheet and measures 24.66 KiB. Temporary refraction during selection changes brings Glass to 26.43 KiB raw and 9.65 KiB compressed. React bundles this behavior at 131.32 KiB total raw. The documentation and lab embed the changes at 578.73 and 173.50 KiB raw respectively. The table includes the revised limits. No runtime dependencies were added.

Sprint 21 ships as 0.21.0-beta.0. Touch handling, bounded tab motion and edge lighting bring the stylesheet to 96.11 KiB raw and 18.12 KiB compressed. The CLI embeds that stylesheet and packs to 24.12 KiB. Slider synchronization and pressure tracking bring Glass to 24.17 KiB raw and 8.83 KiB compressed. The standalone lab embeds both at 168.19 KiB raw. The table reflects these changes. Shared overlay placement keeps React at 129.14 KiB raw. No runtime dependencies were added.

Beta 3 extends pressure and highlights to scoped actions and selection controls and shares thumb motion across switches and ranges. The measured gzip sizes are 17.95 KiB for CSS, 43.67 KiB for React and 8.61 KiB for the optional glass renderer. The renderer gzip limit rises from 8 to 9 KiB. CSS and React keep their previous compressed limits. The standalone manual and lab embed the expanded controls. Their raw limits rise to 576 and 168 KiB.

Beta 2 adds button pressure and drag response to the optional renderer and its React bindings. The spring sleeps once settled. The packaged renderer now measures 15.40 KiB packed, 21.04 KiB minified and 7.84 KiB gzipped. Its limits move from 14/19/7 to 16/22/8 KiB. The designer and lab also embed that behavior and measure 567.38 and 160.21 KiB respectively. Their raw limits move to 569 and 161 KiB with the same gzip limits.

Beta 1 adds a shared refraction profile, refractive index control and drag physics for switches and range inputs. Glass measures 13.70 KiB packed, 18.10 KiB minified and 6.90 KiB gzipped. The archive and raw limits increase from 12/15 to 14/19 KiB. The manual now includes the interaction code, lens settings and adjustable cast shadows (564.03 KiB), and the standalone lab now bundles the DOM lens renderer alongside WebGL (157.03 KiB). Their raw limits increase to 566 and 158 KiB. All gzip limits remain unchanged.

Sprints 18–20 ship together as 0.20.0-beta.0. The shared editor, assistant and overlay materials bring CSS to 24.03 KiB packed, 91.02 KiB minified and 17.09 KiB gzipped, up 0.62 KiB compressed. The CLI embeds the CSS and now packs to 23.08 KiB. Adaptive optics and package metadata bring Glass to 11.47 KiB packed. Its 14.76 KiB minified entry stays within the previous limit. The standalone manual now includes the orb renderer and designer, with a 560 KiB raw limit and the original 175 KiB gzip limit. All other budgets remain unchanged.

Sprint 17 extends the shared stylesheet to scheduling, data controls, boards and reporting. CSS measures 22.98 KiB packed, 87.28 KiB minified and 16.47 KiB gzipped. Keeping one stylesheet adds 1.10 KiB compressed for existing consumers. Only the CSS limits increased, from 22/80/16 to 24/89/17 KiB.

Sprint 16 adds shared styles for native choices and navigation, floating labels, the four new React controls and sliding selection highlights. The CSS entry keeps these in a single import for existing applications. It measures 21.19 KiB packed, 79.49 KiB minified and 15.37 KiB compressed, up from 13.45 KiB compressed in Sprint 15. The CSS limits moved from 20/68/15 to 22/80/16 KiB. The other package and page limits are unchanged.

The grid fixture uses 10,000 records, a 360-pixel viewport, 44-pixel rows and three overscan rows. The packed React component must expose the full logical row count and render 10–16 rows including its header on the first render. This bounds initial markup independently of machine speed. Browser tests also check scrolling to the final record. Neither check measures frame rate on user hardware.

If a limit fails, inspect the changed entry, duplicated dependencies, bundled assets and emitted files before adjusting the limit. Record the measured cost and reason alongside any change to [the release check](scripts/release-check.mjs) and this table.

## Release acceptance checks

- Run the unit, browser and package checks above. Compare all 43 packed declaration files with the SHA-256 fingerprints from 0.28.0-beta.0 in [the declaration baseline](scripts/declarations-0.28.json). The check normalizes CRLF and flags even documentation-only changes. Review differences before changing fingerprints. The [strict consumer](scripts/consumer.tsx) compiles scheduling, forms, glass, orbs and DOM lifecycle calls against the packed packages.
- Inspect the runtime contract. The release check compares the runtime name and type of all 96 JavaScript exports against the 0.17.0-alpha.0 Pages archives, compiles a strict consumer, and verifies the versioned manual equals the current one. This guards against removals and changes of runtime kind. It cannot establish behavioral compatibility for every consumer.
- Install the three Playwright engines with `npx playwright install --with-deps chromium firefox webkit`, then run `npm run test:compat`. This exercises offline mobile navigation, switching materials, bottom-sheet dismissal and designer state in all three engines. The full interaction and axe suites run in Chromium. The compatibility job also runs six Studio motion, five report block and four assistant scenarios plus all regression files (2.2.1, 2.5.1 and 2.5.2) in Firefox and WebKit using the local Python server. Review the [manual accessibility checks](ACCESSIBILITY.md) before production use.
- Review the [migration guide](MIGRATION.md), verify the Laravel archive and Go workflows and compare deployed downloads with the local manifest. A passing Pages build does not authorize registry uploads.

### Motion and agent checks on devices

Run these on a physical phone and a desktop browser before production use. Record the device, browser and results with the manual review.

- Open Accordion, Collapsible, Tabs and Switch. Panels must grow and shrink smoothly and tabs must show one moving underline. In a browser without `interpolate-size` or anchor positioning the end state must appear at once.
- Load a page with charts of each kind. Entries must finish within 300 milliseconds and the chart must be complete without script. Scrub the range control and toggle legend buttons while a chart is entering.
- Turn on the glow finish and the brush. Check frame rate while dragging a range slider on a mid-range phone.
- Save SVG and PNG while a chart is still entering. The file must show the complete chart.
- With the device set to reduced motion, check that nothing animates. Set `data-fjord-motion="none"` on `<html>` and check the same.
- Run the plain HTML agent run in the controls lab and the Vue agent run in a Nuxt build. Approve, deny, stop and retry on a touch screen, with the Escape key on a keyboard and with a screen reader.

### 1.0.0 release review

The project owner requested stable 1.0.0 after Sprint 30. This release keeps the rc.1 component implementation. The registry rehearsal accepts stable 1.x versions with the public `latest` channel and rejects prereleases. GitHub distribution and registry uploads are separate decisions.

Manual accessibility review, physical device checks and downstream application trials remain unverified at release. Before production adoption, record the app version, device, browser, assistive technology and results for the [manual review](ACCESSIBILITY.md). Check the [migration scenarios](MIGRATION.md) with your app's own data and themes.

## Distribution checklist

1. Keep all ten workspace versions aligned with the lockfile and the displayed docs version. Start with a clean build so removed modules cannot remain in a package.
2. Check the workflow results for the release commit. Download the Pages archives and compare their SHA-256 digests with the release manifest. These URLs follow the latest deployment, so retain a copy of the release files for reproducibility.
3. Before an npm release, confirm ownership of the package scope, review the package contents and choose the intended distribution tag. Use `latest` only for stable versions. The React starter defaults to the Pages archive. The optional `--npm` flag pins the exact CLI version.
4. Before a Composer release, prepare a separately versioned package source rooted at `integrations/laravel`, with its license and service provider. Confirm the tag and package name before registering that source with Packagist.
