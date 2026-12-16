# Fjord 1.3 data visualization plan

Keep the existing Fjord React API stable. Applications that need the new charts can install the separate React 19 archive. The [package guide](packages/charts/README.md) defines the JSON input and supported formats.

| Work | Acceptance check |
| --- | --- |
| Package and types | Compile a consumer against the packed archive. Keep the existing runtime and declaration compatibility checks. |
| Plot geometry | Exercise all fourteen kinds with server rendering, mixed signs, zeroes and invalid inputs. Render dense sparklines on Canvas and export vector geometry on demand. |
| Interaction | Inspect matching months across charts by keyboard or pointer. Keep source values available in a table when the visible series change. |
| Exports | Verify spreadsheet escaping, SVG serialization, actual PNG decoding and object URL cleanup. |
| Documentation and MCP | Expose the typed Chart component, installation command and variants. Keep the 1.2.0 manual addressable. |
| Packaging | Dry-run all eight archives and check their sizes, integrity, clean installation and public imports. |

## Review before publishing

1. Run `npm ci`, `npm test`, `node scripts/distribute.mjs` and `npm run test:browser`. Run `npm run test:compat` with the Playwright browsers installed.
2. Open `dist/docs/index.html#dashboard`. Compare June orders with sales, toggle a channel, inspect the source table and download each format. Check light and dark backgrounds and reduced motion. Review the [accessibility checklist](ACCESSIBILITY.md) with assistive technology.
3. Review the generated manifest and follow [release checks](RELEASE.md). After deployment, verify the Charts archive, archived manual and hosted MCP registry against the same version.
