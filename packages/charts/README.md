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

| Prop | Default | Effect |
| --- | --- | --- |
| config | required | The kind, title, labels and series to draw |
| syncGroup | none | Links inspection with other charts that use the same name |
| material | none | The Fjord card material |
| finish | flat | Set glow to shade bars from top to bottom, deepen area fills and add a soft halo to lines, the gauge arc and the inspected mark. Text is never filtered. Forced colors, a contrast preference and data-fjord-preset="contrast" show flat series colors without the halo. |
| brush | false | Adds From and To range controls to area, stacked-area and sparkline charts with three or more labels. Other kinds ignore it. |

Charts enter once when they mount. Lines draw on, areas and points fade in, bars grow from the zero line and the gauge sweeps to its value. Each entry ends within 600 milliseconds. A chart entry is longer than an interface transition: it lasts one and a half times `--fj-motion-time`, which is 0.3 seconds by default and 0.42 seconds with `data-fjord-motion="spring"`, and later marks start up to 0.16 seconds after the first. Inspection, legend and range changes use `--fj-motion-time` unchanged. The markup always holds the final geometry, so server output and pages without script show the complete chart. Inspecting a label keeps that mark at full strength and softens the others, and the hairline and markers ease to the new position. The pointer and the range control produce the same plot. Legend changes and new data keep the series that remain and ease their shared geometry. A series that returns enters again and a series that is hidden leaves at once. Chart motion uses --fj-motion-time and --fj-motion-ease from Fjord CSS, with the same values as a fallback when the stylesheet is absent.

The brush controls are two labelled sliders in a named group. Each reports the label at its position, and they stop one label apart. The brush narrows the plot and the inspection range. The table and CSV keep every label.

SVG and PNG downloads finish any running entry first, so a file saved while the chart is still drawing shows the complete chart. A glow finish is included in the file when it is shown on screen.

Sparklines switch to Canvas at 1,000 samples. Other charts and image exports use SVG. Opening the table renders all rows. Aggregate dense data before displaying it on a small screen. Charts render the final state at once, without entries or transitions, under the reduced motion system setting or with data-fjord-motion="reduced" or data-fjord-motion="none" on an ancestor.

The public API also exports chartCSV(config) and downloadChart(svg, config, format) for custom controls. Image downloads need a browser with object URL support and PNG additionally needs Canvas. The chart renders without network requests.
