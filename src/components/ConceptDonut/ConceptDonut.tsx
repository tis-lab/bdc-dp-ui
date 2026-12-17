import { useCallback, useId, useMemo, useRef, useState } from "react";
import type { ECharts } from "echarts/core";
import { Button, useTheme } from "@mui/material";
import { ArrowBack, ChevronRight, InfoOutlined } from "@mui/icons-material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, SERIES_COLORS, echarts, fontPx } from "../../charts";
import { formatCount, formatPercent } from "../../utils/summary";
import type { ConceptCount } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelHeading, PanelNote } from "../Panel/Panel.styles";
import {
  CardSubtitle,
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
  /** Plural name of the items, e.g. "conditions". */
  noun: string;
  /** Largest first. */
  rows: ConceptCount[];
  /** Cohort participants; percentages are of the cohort, not of the pie. */
  total: number;
}

// Hues are never cycled: rows past the palette share one Other slice
const COLORED = SERIES_COLORS.length;

// ----------------------------------------------------------------------

export default function ConceptDonut({ title, noun, rows, total }: Props) {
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

  // Slice and legend entry highlight together, from either side
  const chartRef = useRef<ECharts | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const highlight = useCallback((index: number | null) => {
    const chart = chartRef.current;
    chart?.dispatchAction({ type: "downplay", seriesIndex: 0 });
    if (index !== null)
      chart?.dispatchAction({
        type: "highlight",
        seriesIndex: 0,
        dataIndex: index,
      });
    setActive(index);
  }, []);

  const slices = useMemo(() => {
    const shown = rows.slice(offset);
    const rest = shown.slice(COLORED);
    return [
      ...shown.slice(0, COLORED).map((row, index) => ({
        name: row.label,
        value: row.count,
        approximate: row.approximate,
        color: SERIES_COLORS[index],
        members: [] as ConceptCount[],
      })),
      ...(rest.length > 0
        ? [
            {
              name: `Other (${rest.length})`,
              // Sum of counts; participants may be in several
              value: rest.reduce((sum, row) => sum + row.count, 0),
              approximate: rest.some((row) => row.approximate),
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
          const { name, value, approximate, members } = slices[dataIndex];
          // Other has no participant figure: summed counts overstate people
          const lines = members.length
            ? [`${members.length} more ${noun}`, "Click to view them"]
            : [
                `${formatCount(value, approximate)} participants (${formatPercent(value, total)})`,
              ];
          return [name, ...lines].map(echarts.format.encodeHTML).join("<br/>");
        },
      },
      series: [
        {
          type: "pie",
          // Other sits at the upper left; shift right to leave room for its label
          center: ["58%", "50%"],
          radius: ["44%", "76%"],
          // Keeps the Other label inside narrow columns
          label: { show: false, alignTo: "edge", edgeDistance: 4 },
          labelLine: { show: false },
          emphasis: { focus: "self", scale: true, scaleSize: 4 },
          itemStyle: {
            borderRadius: theme.shape.borderRadius,
            borderColor: theme.palette.background.paper,
            borderWidth: 2,
          },
          // Only Other is labelled, so the slice to select is visible without hovering
          data: slices.map((slice) => ({
            name: slice.name,
            value: slice.value,
            itemStyle: { color: slice.color },
            ...(slice.members.length > 0 && {
              label: {
                show: true,
                position: "outside",
                overflow: "none",
                // Matches the legend button: both drill into Other
                color: theme.palette.primary.main,
                fontSize: fontPx(theme, "caption"),
                fontWeight: theme.typography.fontWeightMedium,
              },
              labelLine: {
                show: true,
                length: 10,
                length2: 8,
                lineStyle: { color: slice.color, width: 2 },
              },
              // Series-level emphasis would hide them on hover
              emphasis: { label: { show: true }, labelLine: { show: true } },
            }),
          })),
        },
      ],
    }),
    [slices, total, noun, theme],
  );

  const onEvents = useMemo(
    () => ({
      click: ({ dataIndex }: { dataIndex: number }) => {
        if (slices[dataIndex]?.members.length) {
          setActive(null);
          drillTo(depth + 1);
        }
      },
      mouseover: ({ dataIndex }: { dataIndex: number }) => setActive(dataIndex),
      mouseout: () => setActive(null),
    }),
    [slices, depth, drillTo],
  );

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <Header>
        <div>
          <PanelHeading id={titleId}>{title}</PanelHeading>
          {depth > 0 && (
            <CardSubtitle>
              Showing ranks {offset + 1}–{rows.length}
            </CardSubtitle>
          )}
        </div>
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
              onChartReady={(chart: ECharts) => (chartRef.current = chart)}
              style={ECHARTS_FILL}
            />
          </ChartArea>
          <Legend aria-label={`${title} legend`}>
            {slices.map((slice, index) => (
              <LegendItem
                key={`${index}-${slice.name}`}
                dimmed={active !== null && active !== index}
                onMouseEnter={() => highlight(index)}
                onMouseLeave={() => highlight(null)}
              >
                <Swatch color={slice.color} aria-hidden />
                {slice.members.length > 0 ? (
                  <LegendButton
                    type="button"
                    onClick={() => {
                      highlight(null);
                      drillTo(depth + 1);
                    }}
                    onFocus={() => highlight(index)}
                    onBlur={() => highlight(null)}
                  >
                    View {slice.members.length} more {noun}
                    <ChevronRight fontSize="small" aria-hidden />
                  </LegendButton>
                ) : (
                  <LegendName title={slice.name}>{slice.name}</LegendName>
                )}
              </LegendItem>
            ))}
          </Legend>
        </Layout>
      ) : (
        <EmptyState description="No data for this cohort." />
      )}
      {rows.length > 0 && (
        <PanelNote>
          <InfoOutlined fontSize="small" aria-hidden />
          <span>
            Hover over a slice for participant counts and cohort percentages.
            Participants may have multiple {noun}.
          </span>
        </PanelNote>
      )}
    </Panel>
  );
}
