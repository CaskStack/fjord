export type ChartKind = 'area' | 'stacked-area' | 'sparkline' | 'grouped-bar' | 'stacked-bar' | 'combo' | 'heatmap' | 'gauge' | 'scatter' | 'bubble' | 'funnel' | 'waterfall' | 'treemap' | 'sankey';

export interface ChartSeries {
  name: string;
  values: readonly number[];
  color?: string;
}

export interface ChartConfig {
  kind: ChartKind;
  title: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
}

export interface PlotProps extends ChartConfig {
  id: string;
  series: readonly (ChartSeries & { color: string })[];
  active: number | null;
  select: (index: number) => void;
  glow?: boolean;
}
