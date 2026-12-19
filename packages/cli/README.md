# Fjord CLI

Run `fjord mcp` to connect a local MCP client over standard input and output. [Tool guide](https://github.com/CaskStack/fjord/blob/main/packages/mcp/README.md)

Use Node 20 or later with the packaged CLI. From a Fjord checkout, run `npm ci` and `npm run build` with Node 24 and then run these commands from the repository root.

```sh
npm pack --workspace @caskstack/fjord-cli
node packages/cli/fjord.mjs init css --dir my-demo
```

To install the tarball offline, run `npm install --offline --no-save ./caskstack-fjord-cli-2.5.0.tgz` from an empty project with the tarball present. Then choose one starter.

```sh
./node_modules/.bin/fjord init css --dir demo
./node_modules/.bin/fjord init react --dir src/components/fjord
```

The CSS starter produces a standalone stylesheet and a directly viewable HTML form. The React starter produces the same stylesheet and a TSX component that imports it. Render FjordDemo in an existing React 19 application with the Fjord React workspace package installed. The CLI does not fetch or install dependencies, modify project configuration or replace existing files. Omit the mode to choose CSS or omit the destination to use the current directory.

## Dashboard applications

Open a terminal in a folder where you want to create a project. Choose either command. Use a new directory so build output cannot replace an existing app.

### Standalone HTML

```sh
npx --yes --package=https://caskstack.github.io/fjord/npm/cli.tgz fjord init dashboard --dir my-dashboard
```

Open `my-dashboard/index.html` directly in a browser. The reporting period updates delivery totals, visits and channel meters with no server or external resources.

### React 19

```sh
npx --yes --package=https://caskstack.github.io/fjord/npm/cli.tgz fjord init dashboard-react --dir my-app
cd my-app
npm install
npm run dev
```

Open the printed local URL. Select Customize to arrange the dashboard and select a channel in the donut chart to inspect it. Layout changes last until reload. The dev server watches JSX. Restart it after editing static assets such as `reports.js`. Run `npm run build` to produce a deployable `dist/` folder.

Both apps include a local stylesheet and sample records in `reports.js`. Edit the records to change the displayed counts. Scaffolding works offline using a previously installed CLI. The React app adds a new `package.json` and needs a separate dependency install. Its Fjord React archive follows the latest deployment. Keep your lockfile and a copy of the matching archive to reproduce a build.

The React dashboard uses the current GitHub Pages archive by default. Once the matching React version is available on npm, use `fjord init dashboard-react --npm --dir dashboard` to pin it to the CLI's exact version. This option only writes the starter manifest. It never installs or publishes packages.

## Application starters

Use Node 24 with a matching Fjord CLI. Each command creates a self-contained project directory with a manifest and local Fjord styles. The CLI leaves dependency installation to you.

```sh
fjord init vue --dir my-vue
fjord init nuxt --dir my-nuxt
fjord init workspace --dir my-workspace
cd my-workspace
npm install
npm run dev
```

- Vue 3 uses Vite and registers the Fjord plugin in main.js. The sample form previews event reminders locally.
- Nuxt 4 server-renders the same form. The project registers the plugin on the server and client in fjord-plugin.ts.
- Workspace uses React 19 and Vite. Open Settings to rename the workspace and return to the visit chart.

Run `npm run build` then `npm run preview` inside the selected app. Use the Vue starter's app.vue in an existing project with FjordPlugin registered, or import the workspace components from app.jsx. Do not scaffold directly over an existing app.

The application starters use GitHub Pages downloads by default. After npm publication, `--npm` pins every Fjord dependency to the CLI version. For local development, run `npm run distribute` from the Fjord repository and point the CLI at its archives.

```sh
node packages/cli/fjord.mjs init nuxt --dir ../local-nuxt --local ./dist/npm
```

This writes absolute file references to the supplied directory. Keep it available for installation. Vue and Nuxt require vue.tgz and dom.tgz. Workspace requires workspace.tgz, react.tgz and charts.tgz. Dashboard React also supports --local and requires react.tgz. Framework and build dependencies still need npm access or a populated cache.
