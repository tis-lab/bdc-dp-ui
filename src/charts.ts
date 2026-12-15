import type { Theme } from "@mui/material";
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

/** A theme font size in px, as ECharts text needs; themes give px, rem or numbers. */
export const fontPx = (theme: Theme, variant: "body2" | "caption"): number => {
  const size = theme.typography[variant].fontSize ?? theme.typography.fontSize;
  if (typeof size === "number") return size;
  const value = parseFloat(size);
  return size.endsWith("rem") ? value * theme.typography.htmlFontSize : value;
};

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

/**
 * One blue, light to dark, for ordered ranges such as measurement bins.
 * Validated as an ordinal ramp: monotone lightness, visible steps, and the
 * lightest step still clears the light surface.
 */
export const RANGE_COLORS = [
  "#84b9f3",
  "#519ced",
  "#257de0",
  "#1b64be",
  "#0f4a96",
  "#0b2f63",
];
