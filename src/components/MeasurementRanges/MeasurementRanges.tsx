import { useId, useMemo } from "react";
import { useTheme } from "@mui/material";
import { InfoOutlined } from "@mui/icons-material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, RANGE_COLORS, echarts, fontPx } from "../../charts";
import { formatCount, formatPercent, statusText } from "../../utils/summary";
import type { MeasurementChart } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelHeading, PanelNote } from "../Panel/Panel.styles";
import {
  BAR_THICKNESS,
  ChartArea,
  Scale,
  ScaleStep,
  ScaleSteps,
} from "./MeasurementRanges.styles";

// ----------------------------------------------------------------------

export interface Props {
  charts: MeasurementChart[];
}

/** Spreads a measurement's bins across the ramp, lowest to highest. */
const rampIndex = (bin: number, bins: number) =>
  bins > 1 ? Math.round((bin * (RANGE_COLORS.length - 1)) / (bins - 1)) : 0;

const unitSuffix = (unit: string | null) => (unit ? ` ${unit}` : "");

// ----------------------------------------------------------------------

export default function MeasurementRanges({ charts }: Props) {
  const theme = useTheme();
  const titleId = useId();

  const slots = Math.max(0, ...charts.map((chart) => chart.bins.length));

  const option = useMemo(() => {
    const radius = theme.shape.borderRadius;

    return {
      aria: { enabled: true },
      textStyle: {
        fontFamily: theme.typography.fontFamily,
        color: theme.palette.text.primary,
      },
      animation: false,
      grid: { left: 0, right: 8, top: 0, bottom: 0, containLabel: true },
      tooltip: {
        trigger: "item",
        formatter: ({
          seriesIndex,
          dataIndex,
        }: {
          seriesIndex: number;
          dataIndex: number;
        }) => {
          const chart = charts[dataIndex];
          const bin = chart.bins[seriesIndex];
          const measured = formatCount(chart.measured, chart.approximate);
          return [
            `${chart.label}: ${bin.label}${unitSuffix(chart.unit)}`,
            bin.count === null
              ? statusText(bin.status).message
              : `${formatCount(bin.count, bin.approximate)} participants (${formatPercent(bin.count, chart.measured)} of ${measured} measured)`,
          ]
            .map(echarts.format.encodeHTML)
            .join("<br/>");
        },
      },
      xAxis: {
        type: "value",
        max: 100,
        axisLabel: {
          formatter: "{value}%",
          fontSize: fontPx(theme, "caption"),
          color: theme.palette.text.secondary,
        },
        splitLine: { lineStyle: { color: theme.palette.divider } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: charts.map((chart) => chart.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          formatter: (_: string, i: number) =>
            `{name|${charts[i].label}}\n{unit|${charts[i].unit ?? ""}}`,
          rich: {
            name: {
              fontSize: fontPx(theme, "body2"),
              lineHeight: fontPx(theme, "body2") * 1.4,
            },
            unit: {
              fontSize: fontPx(theme, "caption"),
              lineHeight: fontPx(theme, "caption") * 1.4,
              color: theme.palette.text.secondary,
            },
          },
        },
      },
      series: Array.from({ length: slots }, (_, slot) => ({
        type: "bar",
        barWidth: BAR_THICKNESS,
        barGap: "25%",
        data: charts.map((chart) => {
          const bin = chart.bins[slot];
          const share =
            bin?.count != null && chart.measured
              ? (bin.count / chart.measured) * 100
              : null;
          return {
            name: bin ? `${chart.label} ${bin.label}` : chart.label,
            value: share,
            itemStyle: {
              color: RANGE_COLORS[rampIndex(slot, chart.bins.length)],
              borderRadius: [0, radius, radius, 0],
            },
          };
        }),
      })),
    };
  }, [charts, slots, theme]);

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <PanelHeading id={titleId}>Measurements</PanelHeading>
      {charts.length > 0 ? (
        <>
          <Scale aria-hidden>
            Lower values
            <ScaleSteps>
              {Array.from({ length: slots }, (_, slot) => (
                <ScaleStep
                  key={slot}
                  color={RANGE_COLORS[rampIndex(slot, slots)]}
                />
              ))}
            </ScaleSteps>
            Higher values
          </Scale>
          <ChartArea rows={charts.length} bars={slots}>
            <ReactEChartsCore
              echarts={echarts}
              option={option}
              style={ECHARTS_FILL}
            />
          </ChartArea>
          <PanelNote>
            <InfoOutlined fontSize="small" aria-hidden />
            <span>
              Each bar is the share of participants with that measurement who
              fall in the range, lowest to highest. Participants can be counted
              in more than one range, so shares can add up to more than 100%.
            </span>
          </PanelNote>
        </>
      ) : (
        <EmptyState description="No data for this cohort." />
      )}
    </Panel>
  );
}
