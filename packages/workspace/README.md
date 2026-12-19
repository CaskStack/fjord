# Fjord Workspace

Fjord Workspace adds application navigation, data tables, reports and forms to React 19. It also exports a framework-independent theme module. Source and examples target the matching 2.0.0 archives.

## Try an application

From the repository root with Node 24, run `npm ci` and `npm run distribute`. To build against the local release:

```sh
node packages/cli/fjord.mjs init workspace --local dist/npm --dir cellar
cd cellar
npm install
npm run dev
```

For an existing React app, install the matching CSS, React, Charts and Workspace archives alongside React 19 and React DOM 19. Import the stylesheet once. The theme-only entry works without React.

```tsx
import '@caskstack/fjord-css'
import { WorkspaceShell, DataGrid, GridActions } from '@caskstack/fjord-workspace'

export function Orders() {
  return <WorkspaceShell label="Cellar" current="/orders"
    items={[{label:'Orders',href:'/orders'}]}>
    <DataGrid label="Orders" storageKey="cellar:orders:views"
      columns={[{key:'channel',label:'Channel',frozen:true},
                {key:'orders',label:'Orders',aggregate:'sum'}]}
      rows={[{id:1,channel:'Online',orders:64},{id:2,channel:'Club',orders:34}]}
      actions={(rows,columns) => <GridActions title="Orders" rows={rows} columns={columns}/>}/>
  </WorkspaceShell>
}
```

## Grid behavior

Use stable unique row IDs and column keys. Set a fixed rowHeight and height to bound the window. Pinning yields to available space on small screens. Use arrow keys to move, Enter on a header to sort, Shift+Enter to add another sort and F2 on editable cells to start editing. Commit with Enter or cancel with Escape. Apply edits in the parent through onEdit. Column controls also support resizing, freezing and reordering without a pointer.

Use parentKey for a hierarchy. Grouping temporarily flattens the hierarchy. Column aggregates support sum, mean and count. Named views can store filter text in localStorage. Use a separate storageKey for each user, tenant and grid or omit it to keep views in memory. Do not save sensitive filters on shared devices.

In remote mode, pass only the returned rows and supply server with zero-based page, pageSize, total, loading and onQuery. Use the query to request the next page and apply the provided sort and filters on the server. Ignore stale responses. Grouping, charting and exports operate on the supplied page. In local mode exports include all filtered rows, including collapsed descendants. Chart previews are limited to the first 100 rows. Numeric measures require finite values for every selected row.

Use gridCSV and gridWorkbook to generate files without UI. CSV protects formula-like strings. The Excel workbook uses inline text and numeric and boolean cell types, with one data sheet. Large exports are built in memory. Use a server export for unbounded datasets.

## Other components

- WorkspaceShell takes items with unique href and optional children. Set current to the active href and use onNavigate for local routing. Use mainAs="div" inside another main landmark.
- AnalyticsDashboard takes a label, distinct category labels and named numeric series. Use defaultWidgets and onWidgetsChange for layout integration. A storageKey saves widget configuration on the device. Values stay in application state.
- SmartForm takes steps with titled groups of fields. Use when for conditional fields. Validators receive the field value, current values and an AbortSignal. Checkbox strings are "true" or empty. Submit returns field errors or a general _form message. Always repeat validation at the server boundary.

## Connected reports

Give each account and report its own stable `storageKey`. The version 1 layout stores widget definitions, order, width and visibility. Periods and row values stay with the host. Use `rangeControls={false}` when the parent already filters the chart labels, series and grid rows together.

A chart widget can set `liquid` for glass surfaces, translucent grouped bars and smooth unstacked curves, `patterns` for bar and area fills, `glow` for the chart finish and `brush` for plot-only zoom. Brush controls need three or more labels and an area, bar, combo or sparkline chart. The editor uses `chartIssue(config)` from Fjord Charts to explain unavailable displays. Changing filters can temporarily make a saved chart unavailable. Restore a compatible selection or edit the widget.

Use the rows and columns supplied to DataGrid’s `actions` callback for downloads. Local grids pass matching rows in sort order. Server grids pass the supplied page. The starter simulates a server by applying `queryGridRows(rows, query)` to the full fixture before slicing the requested page. A real service must enforce account access and filter before pagination.

## Shared tokens

```ts
import { createTheme, themeCSS, themeAttributes } from '@caskstack/fjord-workspace/theme'
const theme = createTheme('dark')
theme.colors.primary = '#73efec'
const css = themeCSS(theme)
const attributes = themeAttributes(theme)
```

Load the generated CSS and apply the returned attributes to a container. Use parseTheme to round-trip exported JSON or generated CSS. Arbitrary stylesheets are unsupported. Test contrast against the actual backdrop after applying tokens.
