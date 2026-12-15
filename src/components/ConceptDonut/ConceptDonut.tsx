import { useId, useMemo } from "react";
import { useTheme } from "@mui/material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, SERIES_COLORS, echarts } from "../../charts";
import type { ConceptCount } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelTitle } from "../Panel/Panel.styles";
import {
  ChartArea,
  Layout,
  Legend,
  LegendItem,
  LegendName,
  Swatch,
} from "./ConceptDonut.styles";

// ----------------------------------------------------------------------

export interface Props {
  title: string;
  /** Largest first. */
  rows: ConceptCount[];
}

// Hues are never cycled: rows past the palette share one Other slice
const COLORED = SERIES_COLORS.length;

// ----------------------------------------------------------------------

export default function ConceptDonut({ title, rows }: Props) {
  const theme = useTheme();
  const titleId = useId();
  const otherColor = theme.palette.grey[400];

  const slices = useMemo(() => {
    const rest = rows.slice(COLORED);
    return [
      ...rows.slice(0, COLORED).map((r, i) => ({
        name: r.label,
        value: r.count,
        color: SERIES_COLORS[i],
        members: [] as string[],
      })),
      ...(rest.length > 0
        ? [
            {
              name: `Other (${rest.length})`,
              // Sum of counts; participants may be in several
              value: rest.reduce((sum, r) => sum + r.count, 0),
              color: otherColor,
              members: rest.map((r) => r.label),
            },
          ]
        : []),
    ];
  }, [rows, otherColor]);

  const option = useMemo(
    () => ({
      aria: { enabled: true },
      textStyle: { fontFamily: theme.typography.fontFamily },
      animation: false,
      tooltip: {
        trigger: "item",
        formatter: ({ dataIndex }: { dataIndex: number }) => {
          const { name, value, members } = slices[dataIndex];
          const lines = members.length
            ? members
            : [`${value.toLocaleString()} participants`];
          return [name, ...lines].map(echarts.format.encodeHTML).join("<br/>");
        },
      },
      series: [
        {
          type: "pie",
          radius: ["50%", "85%"],
          label: { show: false },
          labelLine: { show: false },
          itemStyle: {
            borderRadius: 3,
            borderColor: theme.palette.background.paper,
            borderWidth: 2,
          },
          data: slices.map((s) => ({
            name: s.name,
            value: s.value,
            itemStyle: { color: s.color },
          })),
        },
      ],
    }),
    [slices, theme],
  );

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <PanelTitle id={titleId}>{title}</PanelTitle>
      {rows.length > 0 ? (
        <Layout>
          <ChartArea>
            <ReactEChartsCore
              echarts={echarts}
              option={option}
              style={ECHARTS_FILL}
            />
          </ChartArea>
          <Legend aria-label={`${title} legend`}>
            {slices.map((s) => (
              <LegendItem key={s.name}>
                <Swatch color={s.color} aria-hidden />
                <LegendName title={s.name}>{s.name}</LegendName>
              </LegendItem>
            ))}
          </Legend>
        </Layout>
      ) : (
        <EmptyState description="No data for this cohort." />
      )}
    </Panel>
  );
}
