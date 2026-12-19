# Fjord on Cloudflare

The Worker serves Studio, documentation, the lab, Vue, release downloads and the read-only MCP service from one build. The intended primary host is fjordui.com. The www hostname issues a permanent redirect preserving the path and query. The GitHub Pages build stays intact for existing clients.

## GitHub deploy

`.github/workflows/cloudflare.yml` deploys the Worker after the Components workflow passes on a push to main, and can be run by hand from the Actions tab. It runs the build and deploy commands below on Node 24 and then `node cloudflare/check.mjs` against fjordui.com. Add two repository secrets under Settings → Secrets and variables → Actions: `CLOUDFLARE_API_TOKEN`, a token made from the **Edit Cloudflare Workers** template with the account and the fjordui.com zone selected, and `CLOUDFLARE_ACCOUNT_ID`. Until both exist the job skips with a notice. Use either this workflow or Workers Builds, not both.

## Workers Builds

Connect CaskStack/fjord with production branch main, root directory / and Worker name `fjord-ui`. Use Node 24, the committed npm lockfile and the following build and deploy commands. Disable deployment of non-production branches. Only connect these custom domains in the account that owns the zone.

```sh
npm run distribute && node cloudflare/build.mjs
npx wrangler@4.174.0 deploy
```

For a fresh checkout first run `npm ci`. The build verifies the release and copies dist into an isolated static asset directory. Keep the npm archives byte-identical to Pages. The Worker bundle stays outside that public directory. No Cloudflare credentials belong in this repository.

## Verification

Run `npx wrangler@4.174.0 dev --local` and then `node cloudflare/check.mjs http://localhost:8787`. After deployment run `node cloudflare/check.mjs` to include the public www redirect. Check DNS and TLS for both domains before advertising the new address.

Use Streamable HTTP at `https://fjordui.com/mcp`. This public endpoint accepts JSON-RPC POST requests up to 64 KiB. Browser navigation shows setup instructions. Event-stream probes and generic GET requests return 405. Tools use the public catalog and have no access to project files. The existing endpoint at `https://caskstack.com/mcp/fjord` remains independent. Existing CLI archives still refer to Pages. Change the defaults in a future package release.

Roll back to the last working Worker version in Cloudflare if verification fails. Keep the Pages deployment and CaskStack endpoint available during rollback.
