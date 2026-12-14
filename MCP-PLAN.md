# Fjord 1.2 MCP release plan

1. Generate the registry from the same component reference and declarations as the manual. Fail the build for undocumented exports, missing examples or machine-specific paths. Publish the JSON and llms.txt through Pages.
2. Serve nine read-only tools over local standard I/O and stateless HTTP. Package both the standalone binary and the existing CLI with their own offline copy. Keep MCP out of browser bundles.
3. Verify discovery, calls and error handling with an MCP client. Type-check each generated layout. Test both packed entry points in isolation. Run the existing UI, browser, integration and package checks.
4. Deploy the release artifacts and the private hosted connector. Check the public registry, archives, hosted discovery and one component call against the same version.
5. For each release, regenerate both bundles, repeat the checks and refresh the connector. Keep file writes and dependency installation under the developer's control.

See the [setup guide and examples](packages/mcp/README.md).
