import { useId, useMemo } from "react";
import { useTheme } from "@mui/material";
import { InfoOutlined } from "@mui/icons-material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, RANGE_COLORS, echarts, fontPx } from "../../charts";
import { percentOf } from "../../utils/summary";
import type { MeasurementChart } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelHeading, PanelNote } from "../Panel/Panel.styles";
import {
  ChartArea,
  Scale,
  ScaleStep,
  ScaleSteps,
} from "./MeasurementRanges.styles";

// ----------------------------------------------------------------------

export interface Props {
  charts: MeasurementChart[];
}

// Segments narrower than this share of the bar go unlabelled
const LABEL_MIN_SHARE = 10;

// Steps from here on are dark enough for light text
const DARK_FROM = 2;

/** Spreads a measurement's bins across the ramp, lowest to highest. */
const rampIndex = (bin: number, bins: number) =>
  bins > 1 ? Math.round((bin * (RANGE_COLORS.length - 1)) / (bins - 1)) : 0;

const unitSuffix = (unit: string | null) => (unit ? ` ${unit}` : "");

// ----------------------------------------------------------------------

export default function MeasurementRanges({ charts }: Props) {
  const theme = useTheme();
  const titleId = useId();

  const option = useMemo(() => {
    const slots = Math.max(0, ...charts.map((c) => c.bins.length));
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
          const measured = chart.bins.reduce((sum, b) => sum + b.count, 0);
          return [
            `${chart.label}: ${bin.label}${unitSuffix(chart.unit)}`,
            `${bin.count.toLocaleString()} participants (${percentOf(bin.count, measured)}% of ${measured.toLocaleString()} measured)`,
          ]
            .map(echarts.format.encodeHTML)
            .join("<br/>");
        },
      },
      // Each bar is one measurement's participants, split by its own ranges
      xAxis: { type: "value", max: 100, show: false },
      yAxis: {
        type: "category",
        inverse: true,
        data: charts.map((c) => c.label),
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
        stack: "ranges",
        barWidth: 28,
        data: charts.map((chart) => {
          const bin = chart.bins[slot];
          if (!bin)
            return {
              name: chart.label,
              value: 0,
              itemStyle: { borderWidth: 0 },
            };

          const measured = chart.bins.reduce((sum, b) => sum + b.count, 0);
          const share = measured ? (bin.count / measured) * 100 : 0;
          const step = rampIndex(slot, chart.bins.length);
          const last = slot === chart.bins.length - 1;
          return {
            name: `${chart.label} ${bin.label}`,
            value: share,
            itemStyle: {
              color: RANGE_COLORS[step],
              borderColor: theme.palette.background.paper,
              borderWidth: 2,
              borderRadius: [
                slot === 0 ? radius : 0,
                last ? radius : 0,
                last ? radius : 0,
                slot === 0 ? radius : 0,
              ],
            },
            label: {
              show: share >= LABEL_MIN_SHARE,
              position: "inside",
              formatter: bin.label,
              fontSize: fontPx(theme, "caption"),
              color:
                step >= DARK_FROM
                  ? theme.palette.common.white
                  : theme.palette.text.primary,
            },
          };
        }),
      })),
    };
  }, [charts, theme]);

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <PanelHeading id={titleId}>Measurements</PanelHeading>
      {charts.length > 0 ? (
        <>
          <Scale aria-hidden>
            Lower values
            <ScaleSteps>
              {RANGE_COLORS.map((color) => (
                <ScaleStep key={color} color={color} />
              ))}
            </ScaleSteps>
            Higher values
          </Scale>
          <ChartArea>
            <ReactEChartsCore
              echarts={echarts}
              option={option}
              style={ECHARTS_FILL}
            />
          </ChartArea>
          <PanelNote>
            <InfoOutlined fontSize="small" aria-hidden />
            <span>
              Each bar splits the participants with that measurement into value
              ranges, lowest to highest. Hover over a segment for its
              participant count.
            </span>
          </PanelNote>
        </>
      ) : (
        <EmptyState description="No data for this cohort." />
      )}
    </Panel>
  );
}
