import { useId, useMemo } from "react";
import { Typography, useTheme } from "@mui/material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, echarts } from "../../charts";
import type { MeasurementChart } from "../../utils/visualizations";
import { PanelSection } from "../Panel/Panel.styles";
import { ChartArea } from "./MeasurementHistogram.styles";

// ----------------------------------------------------------------------

export interface Props {
  chart: MeasurementChart;
}

// ----------------------------------------------------------------------

export default function MeasurementHistogram({ chart }: Props) {
  const theme = useTheme();
  const titleId = useId();

  const option = useMemo(
    () => ({
      aria: { enabled: true },
      textStyle: {
        fontFamily: theme.typography.fontFamily,
        color: theme.palette.text.secondary,
      },
      animation: false,
      grid: { left: 0, right: 0, top: 16, bottom: 0, containLabel: true },
      xAxis: {
        type: "category",
        data: chart.bins.map((b) => b.label),
        axisTick: { show: false },
      },
      yAxis: { type: "value", splitNumber: 3 },
      series: [
        {
          type: "bar",
          barCategoryGap: "10%",
          itemStyle: {
            color: theme.palette.primary.main,
            borderRadius: [
              theme.shape.borderRadius,
              theme.shape.borderRadius,
              0,
              0,
            ],
          },
          data: chart.bins.map((b) => b.count),
        },
      ],
    }),
    [chart, theme],
  );

  return (
    <PanelSection aria-labelledby={titleId}>
      <Typography id={titleId} component="h3" variant="subtitle2">
        {chart.label}
        {chart.unit && (
          <Typography component="span" variant="body2" color="text.secondary">
            {` (${chart.unit})`}
          </Typography>
        )}
      </Typography>
      <ChartArea>
        <ReactEChartsCore
          echarts={echarts}
          option={option}
          style={ECHARTS_FILL}
        />
      </ChartArea>
    </PanelSection>
  );
}
