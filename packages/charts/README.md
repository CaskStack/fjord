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

Each named series needs one finite number per label. Use distinct series names and category labels. Colors accept three or six hexadecimal digits with a leading #. The default palette repeats after six series. Each default colour keeps at least 3:1 against light surfaces, as WCAG 2.2 asks of graphical objects, and switches to a lighter partner under a dark colour scheme that keeps at least 4.5:1 against Fjord's dark surfaces, solid or glass. Colours you supply are drawn as given, so check their contrast against the surfaces you use.

Patterns help when a chart is printed in black and white or read by someone who cannot tell the series colours apart. Give a series `pattern: 'hatch'` for diagonal stripes, `pattern: 'dots'` for a dot grid or `pattern: 'solid'` for a flat fill. Set `patterns: true` on the config to give every series without its own pattern the next of solid, hatch and dots. Patterns fill grouped, stacked and combo bars, area and stacked-area fills, waterfall steps and funnel stages, and the legend swatch shows the same tile. Lines, points, the heatmap, the treemap, the sankey, the radar, the gauge and the dense canvas sparkline keep their flat colour. An unknown pattern name is ignored. A pattern replaces the glow gradient on that series. Under forced colors the tile draws its marks in CanvasText on Canvas, so the pattern stays visible when the series colours give way. The contrast preset keeps patterns as they are. Patterns are SVG `<pattern>` elements, so SVG and PNG downloads include them.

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
| radar | Three or more labels, one per axis, and one or more nonnegative series on a shared scale with at least one value above zero. Each series draws one outline. |

Hover or tap a mark, or focus the range control and use arrow keys, Home or End. Escape clears inspection. Charts sharing a syncGroup in one document follow matching labels. Use a different group per dashboard. Legend buttons toggle independent series. The table and CSV always include all data. SVG and double-resolution PNG capture the visible plot. Text beginning with spreadsheet formula characters gets a protective apostrophe in CSV.

| Prop | Default | Effect |
| --- | --- | --- |
| config | required | The kind, title, labels and series to draw |
| syncGroup | none | Links inspection with other charts that use the same name |
| material | none | The Fjord card material |
| liquid | false | Frost the chart surface. Draw translucent grouped bars with a lit rim and smooth SVG lines through the measured samples on unstacked area, sparkline and combo plots. Stacked plots retain straight segments. Patterns take priority on patterned bars. |
| finish | flat | Set glow to shade bars from top to bottom, deepen area fills and light lines, radar outlines, the gauge arc and the inspected mark with a soft bloom. Under a dark colour scheme lines and outlines also carry a pale core tinted from the series colour, so they read as light shining through the glass; light surfaces keep the full series colour for contrast. Text is never filtered. Forced colors, a contrast preference and data-fjord-preset="contrast" show flat series colors without the halo. |
| brush | false | Adds From and To range controls to area, stacked-area, sparkline, grouped-bar, stacked-bar and combo charts with three or more labels. Other kinds ignore it. |

Charts enter once when they mount. Lines draw on, areas and points fade in, bars grow from the zero line and the gauge sweeps to its value. Each entry ends within 300 milliseconds, staggers included: a mark's entry lasts four fifths of `--fj-motion-time`, which Fjord CSS caps at 0.28 seconds, and later marks start up to 64 milliseconds after the first. Inspection, legend and range changes use `--fj-motion-time` unchanged. The markup always holds the final geometry, so server output and pages without script show the complete chart. Inspecting a label keeps that mark at full strength and softens the others, and the hairline and markers ease to the new position. The pointer and the range control produce the same plot. Legend changes and new data keep the series that remain and ease their shared geometry. A series that is hidden fades out where it stood while the others take its room, and a series that returns fades in as it enters again. Both fades take `--fj-motion-time`. The hidden series leaves the readout and downloads at once. Chart motion uses --fj-motion-time and --fj-motion-ease from Fjord CSS, with the same values as a fallback when the stylesheet is absent.

The brush controls are two labelled sliders in a named group. Each reports the label at its position, and they stop one label apart. Use Tab to reach them and the arrow keys, Home or End to move them. The brush narrows the plot and the inspection range. The readout and the inspection slider follow the labels in view. The table and CSV keep every label. When the span changes, lines, area fills, bars and points ease from the old span to the new one instead of jumping: the plot keeps every point and maps the span onto its width, and marks outside it slide behind the edge of the plot. Axis labels and grid lines move at once. Browsers that cannot interpolate the CSS `d` property move lines and area fills at once as well. A brushed chart with more than 1,000 labels, and the canvas sparkline, draw the span alone without easing.

SVG and PNG downloads finish any running entry first, so a file saved while the chart is still drawing shows the complete chart. A glow finish is included in the file when it is shown on screen.

Sparklines switch to Canvas at 1,000 samples. Other charts and image exports use SVG. Opening the table renders all rows. Aggregate dense data before displaying it on a small screen. Charts render the final state at once, without entries or transitions, under the reduced motion system setting or with data-fjord-motion="reduced" or data-fjord-motion="none" on an ancestor. Hiding or showing a series and moving the brush are instant there too.

## Period switcher

`PeriodSwitcher` shows one chart at a time from a set of periods, such as the last 7, 30 and 90 days. The choices are native radio buttons in a fieldset named by `label`, styled as segments, so Tab reaches the group and the arrow keys move between periods. Each period has an `id`, a `label`, a chart `config` and optional `stats`, the headline figures shown above the chart. A status region announces the new period and its figures when someone changes it, never on first render. Periods whose configs share a kind keep the same chart, so lines, bars and outlines ease to the new values and the inspected label stays selected when the new period has it. A change of kind redraws the chart.

```tsx
import { PeriodSwitcher, type ChartPeriod } from '@caskstack/fjord-charts'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4']
const periods: ChartPeriod[] = [
  { id: 'week', label: '7 days', stats: [{ label: 'Orders', value: '174', change: '+6%' }],
    config: { kind: 'area', title: 'Orders', labels: days, series: [{ name: 'Orders', values: [18, 14, 21, 20, 31, 39, 31] }] } },
  { id: 'month', label: '30 days', stats: [{ label: 'Orders', value: '742' }],
    config: { kind: 'area', title: 'Orders', labels: weeks, series: [{ name: 'Orders', values: [174, 186, 183, 199] }] } },
]

<PeriodSwitcher label="Period" periods={periods} defaultValue="week" finish="glow" />
```

| Prop | Default | Effect |
| --- | --- | --- |
| label | required | Names the group of period choices |
| periods | required | The periods to choose from, in order |
| value | none | The selected period id when the parent keeps the state |
| defaultValue | first period | The period shown first when the switcher keeps its own state |
| onChange | none | Called with the id of the period someone chooses |

`syncGroup`, `material`, `liquid`, `finish` and `brush` pass through to the chart. An unknown `value` shows the first period. The segment change follows `--fj-motion-time` and stops under reduced motion and `data-fjord-motion`. Under forced colors the selected period uses Highlight. The segments share the markup and classes of `GlassSegmentedControl`, so with Fjord CSS loaded they take the same glass finish; without it the switcher keeps a plain fallback style.

The public API also exports chartCSV(config) and downloadChart(svg, config, format) for custom controls. Image downloads need a browser with object URL support and PNG additionally needs Canvas. The chart renders without network requests.
