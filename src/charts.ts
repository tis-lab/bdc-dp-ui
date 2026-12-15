import * as echarts from "echarts/core";
import { BarChart, PieChart } from "echarts/charts";
import {
  AriaComponent,
  GridComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

// Only registered chart types and components are bundled; register new ones here
echarts.use([
  PieChart,
  BarChart,
  GridComponent,
  AriaComponent,
  TooltipComponent,
  CanvasRenderer,
]);

export { echarts };

// echarts-for-react sizes itself inline (300px default), so it needs a style, not a class
export const ECHARTS_FILL = { width: "100%", height: "100%" };

/**
 * Categorical hues in fixed order, validated for colour-vision deficiency on a
 * light surface. Never cycled: series past the last slot need another encoding.
 */
export const SERIES_COLORS = [
  "#257de0",
  "#f47230",
  "#00b894",
  "#f2a600",
  "#ee7fac",
  "#008a17",
  "#6a4ce2",
  "#ec4647",
];
