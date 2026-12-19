export type ChartKind = 'area' | 'stacked-area' | 'sparkline' | 'grouped-bar' | 'stacked-bar' | 'combo' | 'heatmap' | 'gauge' | 'scatter' | 'bubble' | 'funnel' | 'waterfall' | 'treemap' | 'sankey' | 'radar';

export interface ChartSeries {
  name: string;
  values: readonly number[];
  color?: string;
  /** Fills bars and areas with a pattern as well as the colour, for print and colour vision differences. */
  pattern?: ChartPattern;
}

export type ChartPattern = 'solid' | 'hatch' | 'dots';

export interface ChartConfig {
  kind: ChartKind;
  title: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** true gives each series without its own pattern the next of solid, hatch and dots. */
  patterns?: boolean;
}

export interface PlotProps extends ChartConfig {
  id: string;
  series: readonly (ChartSeries & { color: string; pattern?: ChartPattern })[];
  active: number | null;
  /** The first and last label index drawn across the plot width. Marks outside it are clipped. */
  domain?: readonly [number, number];
  /** Draw only the marks of these series, without axes or pointer targets, as a fading copy. */
  ghost?: readonly string[];
  /** Series shown again from the legend. They fade in as they enter. */
  returning?: readonly string[];
  select: (index: number) => void;
  glow?: boolean;
  liquid?: boolean;
}
