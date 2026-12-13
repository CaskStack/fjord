# Fjord with Laravel Go and Inertia

This local example checks the length of a sample email subject. Laravel Go handles the GET request and passes a status and message to the Inertia page. React shows the pending orb only while a visit is active. Nothing is mailed or stored in a database. Use sample text because the query appears in the URL and browser history.

## Run

Use Go 1.27 and Node 24. From the Fjord repository root, run the following commands.

```sh
npm ci
npm run build
cd examples/laravel-go
npm ci
npm run build
go test ./...
go run .
```

Visit [127.0.0.1:8088](http://127.0.0.1:8088). Submit a blank subject, a short subject and a subject longer than 60 characters. The server trims whitespace and counts Unicode code points. Refresh the page to repeat the check.

The demo uses an embedded HTML shell, local assets and an ephemeral app key. Restarting the process resets sessions. Rebuild both JavaScript bundles after modifying the shared components. The example uses the parent workspace packages directly and does not depend on a published Fjord release.
