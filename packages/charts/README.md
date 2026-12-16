# Fjord Charts

An optional React 19 package. Use the same JSON data from Laravel, Go or a static site. No chart engine or server is required. Install the matching charts archive alongside React. Load Fjord CSS for the glass or solid card finish.

```tsx
import { Chart, type ChartConfig } from '@caskstack/fjord-charts'

const orders: ChartConfig = {
  title: 'Orders by channel',
  kind: 'stacked-bar',
  labels: ['April', 'May', 'June'],
  series: [
    { name: 'Online', values: [81, 92, 117], color: '#087dba' },
    { name: 'Tasting room', values: [42, 77, 93] }
  ]
}

export function Report() {
  return <Chart config={orders} syncGroup="orders" material="glass" />
}
```

Each named series needs one finite number per label. Use distinct series names and category labels. Colors accept three or six hexadecimal digits with a leading #. The default palette repeats after six series.

| Kind | Data |
| --- | --- |
| area, sparkline, grouped-bar, heatmap | One or more series on a shared scale |
| stacked-bar, stacked-area | Additive series in the same units. Positive and negative values stack separately. |
| combo | One or more bar series followed by one line in the same units |
| gauge | A single percentage between 0 and 100 |
| scatter, bubble | X, Y and, for bubbles, a nonnegative area weight |
| funnel, treemap | One nonnegative series with a positive total. Supply funnel stages in order. |
| waterfall | One series of signed changes from zero |
| sankey | One nonnegative series of two-stage flows with positive total. Label each flow as Email → Pickup, for example. |

Hover or tap a mark, or focus the range control and use arrow keys, Home or End. Escape clears inspection. Charts sharing a syncGroup in one document follow matching labels. Use a different group per dashboard. Legend buttons toggle independent series. The table and CSV always include all data. SVG and double-resolution PNG capture the visible plot. Text beginning with spreadsheet formula characters gets a protective apostrophe in CSV.

Sparklines switch to Canvas at 1,000 samples. Other charts and image exports use SVG. Opening the table renders all rows. Aggregate dense data before displaying it on a small screen. Respect reduced motion with the system setting or data-fjord-motion="reduced" on an ancestor.

The public API also exports chartCSV(config) and downloadChart(svg, config, format) for custom controls. Image downloads need a browser with object URL support and PNG additionally needs Canvas. The chart renders without network requests.
