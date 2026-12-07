// Charts
export {
  AreaChart,
  BarChart,
  Chart,
  ComboChart,
  DonutChart,
  LineChart,
  SparkAreaChart,
  SparkBarChart,
  SparkLineChart,
} from "./chart";
export type {
  AreaChartProps,
  BarChartProps,
  ChartField,
  ChartFieldDefinition,
  ChartFieldKey,
  ChartFieldType,
  ChartLayer,
  ChartMark,
  ChartProps,
  ChartValueChangeEvent,
  ComboChartProps,
  DonutChartProps,
  LineChartProps,
  SparkChartProps,
} from "./chart";
// Theming
export { cssColorToHex } from "./core/color-to-hex";
export { createResolvedCssVars } from "./core/css-vars";
export { buildTokenTheme, useTokenTheme } from "./core/token-theme";
// Core
export { buildSeriesTooltipRenderer, Echart } from "./core/echart";

export type {
  EchartAxisPointerEvent,
  EchartCustomTooltipPayloadItem,
  EchartCustomTooltipProps,
  EchartProps,
  EchartSeriesClickEvent,
  EchartTooltipFormatter,
  EchartTooltipParams,
  EchartTooltipRenderer,
} from "./core/echart";
export {
  DEFAULT_ECHART_THEME,
  EchartThemeProvider,
  useEchartTheme,
} from "./core/theme";
export type {
  EchartTheme,
  EchartThemeProviderProps,
  EchartTooltipColors,
} from "./core/theme";
// Helpers
export { NAMED_COLORS, resolveColor } from "./helpers/resolve-color";
export type { ColorResolveOptions } from "./helpers/resolve-color";
export { formatTooltipValue } from "./helpers/tooltip";

// Re-exported echarts types so consumers never import echarts directly
export type { EChartsOption, SetOptionOpts } from "echarts";
export type { ECharts, EChartsType } from "echarts/core";
