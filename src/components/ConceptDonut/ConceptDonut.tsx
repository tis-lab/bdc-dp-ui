import { useCallback, useId, useMemo, useState } from "react";
import { Button, useTheme } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, SERIES_COLORS, echarts } from "../../charts";
import { percentOf } from "../../utils/summary";
import type { ConceptCount } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelTitle } from "../Panel/Panel.styles";
import {
  ChartArea,
  Layout,
  Header,
  Legend,
  LegendButton,
  LegendItem,
  LegendName,
  Swatch,
} from "./ConceptDonut.styles";

// ----------------------------------------------------------------------

export interface Props {
  title: string;
  /** Largest first. */
  rows: ConceptCount[];
  /** Cohort participants; percentages are of the cohort, not of the pie. */
  total: number;
}

// Hues are never cycled: rows past the palette share one Other slice
const COLORED = SERIES_COLORS.length;

// ----------------------------------------------------------------------

export default function ConceptDonut({ title, rows, total }: Props) {
  const theme = useTheme();
  const titleId = useId();
  const otherColor = theme.palette.grey[400];

  // Each step into Other shows the next ranks; resets when the rows change
  const [drill, setDrill] = useState({ rows, depth: 0 });
  const depth = drill.rows === rows ? drill.depth : 0;
  const offset = depth * COLORED;
  const drillTo = useCallback(
    (next: number) => setDrill({ rows, depth: next }),
    [rows],
  );

  const slices = useMemo(() => {
    const shown = rows.slice(offset);
    const rest = shown.slice(COLORED);
    return [
      ...shown.slice(0, COLORED).map((r, i) => ({
        name: r.label,
        value: r.count,
        color: SERIES_COLORS[i],
        members: [] as ConceptCount[],
      })),
      ...(rest.length > 0
        ? [
            {
              name: `Other (${rest.length})`,
              // Sum of counts; participants may be in several
              value: rest.reduce((sum, r) => sum + r.count, 0),
              color: otherColor,
              members: rest,
            },
          ]
        : []),
    ];
  }, [rows, offset, otherColor]);

  const option = useMemo(
    () => ({
      aria: { enabled: true },
      textStyle: { fontFamily: theme.typography.fontFamily },
      animation: false,
      tooltip: {
        trigger: "item",
        formatter: ({ dataIndex }: { dataIndex: number }) => {
          const { name, value, members } = slices[dataIndex];
          const figure = (count: number) =>
            `${count.toLocaleString()} (${percentOf(count, total)}%)`;
          const lines = members.length
            ? [
                ...members.map((m) => `${m.label}: ${figure(m.count)}`),
                `Click to see these ${members.length}`,
              ]
            : [
                `${value.toLocaleString()} participants (${percentOf(value, total)}%)`,
              ];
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
    [slices, total, theme],
  );

  const onEvents = useMemo(
    () => ({
      click: ({ dataIndex }: { dataIndex: number }) => {
        if (slices[dataIndex]?.members.length) drillTo(depth + 1);
      },
    }),
    [slices, depth, drillTo],
  );

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <Header>
        <PanelTitle id={titleId}>
          {title}
          {depth > 0 && ` · ranks ${offset + 1}–${rows.length}`}
        </PanelTitle>
        {depth > 0 && (
          <Button
            size="small"
            startIcon={<ArrowBack />}
            onClick={() => drillTo(depth - 1)}
          >
            Back
          </Button>
        )}
      </Header>
      {rows.length > 0 ? (
        <Layout>
          <ChartArea>
            <ReactEChartsCore
              echarts={echarts}
              option={option}
              onEvents={onEvents}
              style={ECHARTS_FILL}
            />
          </ChartArea>
          <Legend aria-label={`${title} legend`}>
            {slices.map((s) => (
              <LegendItem key={s.name}>
                <Swatch color={s.color} aria-hidden />
                {s.members.length > 0 ? (
                  <LegendButton
                    type="button"
                    onClick={() => drillTo(depth + 1)}
                  >
                    {s.name}
                  </LegendButton>
                ) : (
                  <LegendName title={s.name}>{s.name}</LegendName>
                )}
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
