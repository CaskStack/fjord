# Fjord 2.0 application guide

The work planned for 1.3.1 through 1.9 ships together in 2.0.0. The numbers below identify milestones. Use a matching set of 2.0 archives.

| Milestone | Try in the built manual | What to check |
| --- | --- | --- |
| 1.3.1 | #dashboard | Inspect points and toggle series by keyboard. Try reduced motion and malformed input. |
| 1.4 | #DataGrid | Edit a cell, pin and reorder columns, filter, group, save a view and compare CSV and Excel exports. |
| 1.5 | #WorkspaceShell | Navigate at phone width, search commands and return focus to the trigger. |
| 1.6 | #AnalyticsDashboard | Configure a chart and rearrange the report. |
| 1.7 | #SmartForm | Exercise conditional fields, asynchronous validation and error recovery. |
| 1.8 | #vue | Open the separate Vue demo or create a Nuxt project with the CLI. |
| 1.9 | #tokens | Export a theme and import the generated CSS or JSON. |
| 2.0 | [CLI](packages/cli/README.md) and [MCP](packages/mcp/README.md) | Compare the starter, installation guidance and package manifest versions. |

## Choosing a package

[Workspace](packages/workspace/README.md) targets React 19. With remote pagination, exports, grouping and chart previews cover the loaded page. Chart previews use at most 100 rows. For larger reports, query and export the full dataset on the server. Validate form submissions on the server as well.

[Vue](packages/vue/README.md) covers seven controls and Nuxt registration. The grid, dashboard, shell and form are React components. Share styling through Fjord CSS and the framework-independent theme module. Existing Laravel and Go templates can keep their DOM integration.

## Release checks

Follow [release acceptance](RELEASE.md#release-acceptance-checks). Include physical touch and screen reader checks for grid navigation, validation announcements, command focus and glass contrast. After Pages deploys, compare the manifest and hosted MCP catalog versions. Registry publication is a separate operation.
