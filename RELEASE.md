# Preparing a Fjord release

The GitHub Pages distributions and registry releases have separate lifecycles. The checks below build and inspect local artifacts. They do not publish to npm or Packagist.

## Verify a candidate

Use a clean checkout, Node 24, npm and tar. Run these commands at the repository root.

```sh
npm ci
npm test
npm run distribute
npm run test:browser
```

The distribution step packs all six workspaces into `dist/npm` and writes `SHA256SUMS`. To repeat verification against the existing build, run `node scripts/release-check.mjs`. The check fails on missing artifacts, checksum or version mismatches, unexpected dependencies, broken public imports and budget overruns. It unpacks the archives into a temporary consumer project with the React peer and TypeScript types. It also scaffolds both dashboard starters and compares the CLI stylesheet against the bundled CSS package.

Use a local Chromium installation through `CHROMIUM_PATH` if Playwright has no managed browser. Review the Laravel Go tests and browser job on the same commit. For Blade, run the following commands with PHP 8.3 or later and Composer in `integrations/laravel`.

```sh
composer install
composer release:check
```

That check validates Composer metadata, runs the PHP tests and inspects the generated distribution archive. See [the Laravel guide](integrations/laravel/README.md) for package setup.

## Performance budgets

All limits are in KiB (1,024 bytes). Archive limits apply to the complete npm tarball, including declarations and documentation. Browser limits measure the minified ESM entry or bundled stylesheet with esbuild and gzip level 9. React is a consumer-provided peer and is excluded from the React entry. The page limits apply to each complete downloadable HTML file, including its embedded assets.

| Artifact | Archive | Raw | Gzip |
| --- | ---: | ---: | ---: |
| CSS | 24 | 89 | 17 |
| React | 108 | 128 | 45 |
| Orbs | 22 | 36 | 15 |
| Glass | 11 | 15 | 7 |
| CLI | 23 | — | — |
| DOM | 7 | 8 | 3 |
| Studio | — | 500 | 155 |
| Documentation | — | 550 | 175 |
| Lab | — | 150 | 50 |

Sprint 17 extends the shared stylesheet to scheduling, data controls, boards and reporting. CSS measures 22.98 KiB packed, 87.28 KiB minified and 16.47 KiB gzipped. Keeping one stylesheet adds 1.10 KiB compressed for existing consumers. Only the CSS limits increased, from 22/80/16 to 24/89/17 KiB.

Sprint 16 adds shared styles for native choices and navigation, floating labels, the four new React controls and sliding selection highlights. The CSS entry keeps these in a single import for existing applications. It measures 21.19 KiB packed, 79.49 KiB minified and 15.37 KiB compressed, up from 13.45 KiB compressed in Sprint 15. The CSS limits moved from 20/68/15 to 22/80/16 KiB. The other package and page limits are unchanged.

The grid fixture uses 10,000 records, a 360-pixel viewport, 44-pixel rows and three overscan rows. The packed React component must expose the full logical row count and render 10–16 rows including its header on the first render. This bounds initial markup independently of machine speed. Browser tests also check scrolling to the final record. Neither check measures frame rate on user hardware.

If a limit fails, inspect the changed entry, duplicated dependencies, bundled assets and emitted files before adjusting the limit. Record the measured cost and reason alongside any change to [the release check](scripts/release-check.mjs) and this table.

## Distribution checklist

1. Keep all six workspace versions aligned with the lockfile and the displayed docs version. Start with a clean build so removed modules cannot remain in a package.
2. Check the workflow results for the release commit. Download the Pages archives and compare their SHA-256 digests with the candidate manifest. These URLs follow the latest deployment, so retain a copy of the release files for reproducibility.
3. Before an npm release, confirm ownership of the package scope, review the package contents and choose the intended distribution tag. Keep prereleases on the alpha channel. The React starter currently references the Pages archive.
4. Before a Composer release, prepare a separately versioned package source rooted at `integrations/laravel`, with its license and service provider. Confirm the tag and package name before registering that source with Packagist.
