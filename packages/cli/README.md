# Fjord CLI

Use Node 20 or later with the packaged CLI. From a Fjord checkout, run `npm ci` with Node 24 and then run these commands from the repository root.

```sh
npm pack --workspace @caskstack/fjord-cli
node packages/cli/fjord.mjs init css --dir my-demo
```

To install the tarball offline, run `npm install --offline --no-save ./caskstack-fjord-cli-0.10.0-alpha.0.tgz` from an empty project with the tarball present. Then choose one starter.

```sh
./node_modules/.bin/fjord init css --dir demo
./node_modules/.bin/fjord init react --dir src/components/fjord
```

The CSS starter produces a standalone stylesheet and a directly viewable HTML form. The React starter produces the same stylesheet and a TSX component that imports it. Render FjordDemo in an existing React 19 application with the Fjord React workspace package installed. The CLI does not fetch or install dependencies, modify project configuration or replace existing files. Omit the mode to choose CSS or omit the destination to use the current directory.
