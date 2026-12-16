# Fjord MCP

Search Fjord UI, check the props your code needs and return React starters. All nine tools are read-only. The server uses its bundled registry without inspecting the caller's files, downloading packages or executing generated code.

## Local setup

Use Node 20 or newer. Install the standalone package once in a project, then launch the installed binary from your MCP client.

```sh
npm install --save-dev https://caskstack.github.io/fjord/npm/mcp.tgz
./node_modules/.bin/fjord-mcp
```

The command waits for MCP requests on standard input. The packaged Fjord CLI also supports `fjord mcp`. Both entry points run offline after installation. For a client that reads an mcpServers configuration, replace the path with your project directory.

```json
{
  "mcpServers": {
    "fjord": {
      "command": "node",
      "args": ["/absolute/project/node_modules/@caskstack/fjord-mcp/fjord-mcp.mjs"]
    }
  }
}
```

For a quick start, configure the command as `npx` and its arguments as `["--yes","--package=https://caskstack.github.io/fjord/npm/mcp.tgz","fjord-mcp"]`. The download URL follows the current Pages release. Keep the archive, lockfile and [manifest](https://caskstack.github.io/fjord/npm/release.json) together to reproduce a particular release.

Try asking your assistant to find a glass menu, show its required props, then generate a responsive dark dashboard with reduced motion.

## Tools

| Tool | Example arguments |
| --- | --- |
| list_components | `{"offset":0,"limit":20}` |
| search_components | `{"query":"glass dialog"}` |
| get_component | `{"name":"GlassDropdown"}` |
| get_example | `{"name":"GlassSwitch"}` |
| get_theme | `{"preset":"dark","material":"frosted"}` |
| configure_glass | `{"motion":"liquid","tint":"#184956","opacity":0.3,"blur":8}` |
| generate_layout | `{"layout":"dashboard","mode":"dark"}` |
| check_accessibility | `{"name":"Button","foreground":"#222222","background":"#ffffff","visibleFocus":true}` |
| get_installation | `{"framework":"react"}` |

The [registry](https://caskstack.github.io/fjord/registry.json) includes the version, manual URLs, excerpts, type signatures and Fjord-specific properties for every React export. Native HTML attributes are inherited through the listed React types. Documentation snippets may depend on application state or callbacks. Layouts are self-contained TSX starters for dashboard, form and settings. Installation guidance covers React, Charts, HTML, DOM, Go and Laravel.

For the optional charts package, call `get_installation` with `{"framework":"charts"}`. Call `get_component` with `{"name":"Chart"}` for the supported `variants` and `get_example` with the same argument for a stacked area example. For a simple line or bar chart, use `LineChart` or `BarChart` directly from Fjord React.

Accessibility checks use caller-reported behavior and optional opaque colors sampled after compositing. Test glass over each background, keyboard navigation, zoom and assistive technology in the real interface. A clean result does not certify WCAG compliance.

## Hosting and maintenance

From a clean checkout, run `npm ci` and `npm test` with Node 24. The build generates the [AI index](https://caskstack.github.io/fjord/llms.txt), registry, two bundled standard I/O entry points and a Worker-compatible module in `packages/mcp/dist/worker.mjs`. The HTTP entry accepts stateless JSON-RPC POST requests at `/mcp` and supports discovery and legacy initialization. Deploy it behind a gateway that handles authentication, access control and rate limiting. The public Pages site only serves static downloads and documentation.

Run `node scripts/distribute.mjs` to check the release archives. Redeploy the Worker with each release and compare its reported version to the release manifest. Never send private project contents to the hosted endpoint.

## Application components in 2.0

Use `get_installation` with framework `workspace`, `vue` or `nuxt`. Request `DataGrid` or `AnalyticsDashboard` by name for React examples. Native Vue names use a prefix, such as `Vue.FjordButton`. The hosted service has a separate catalog snapshot. Check its version before using generated installation commands against Pages.
