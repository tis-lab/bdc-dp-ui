import { Fragment, useId, useMemo, useState } from "react";
import { Alert, Tab, Tabs, Typography, useTheme } from "@mui/material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, echarts } from "../../charts";
import {
  cohortTotals,
  COUNTS_PRIVACY_NOTE,
  formatCount,
  percentOf,
  statusText,
  type CategoryCount,
  type CohortTotals,
  type DemographicSlot,
} from "../../utils/summary";
import EmptyState from "../EmptyState";
import { MutedSkeleton } from "../LoadingSkeleton";
import { PanelSection, PanelTitle } from "../Panel/Panel.styles";
import {
  BAR,
  BarArea,
  EmptyTrack,
  GAP,
  GRID_TOP,
  HiddenRow,
  Legend,
  LegendNote,
  LINE,
  ROW_HEIGHT,
  RowHead,
  RowsWrap,
} from "./Demographics.styles";
import { CohortSummaryResult } from "../../api/graphql/queries/cohortSummary";
import StatusIcon from "./StatusIcon";

// ----------------------------------------------------------------------
const SKELETON_ROWS = 4;

const SLOTS: { slot: DemographicSlot; label: string }[] = [
  { slot: "sex", label: "Sex" },
  { slot: "race", label: "Race" },
  { slot: "ethnicity", label: "Ethnicity" },
];

export interface Props {
  /** Summary for the current criteria; absent shows the empty state. */
  filteredSummary?: CohortSummaryResult | null;
  /** First load only. */
  isLoading?: boolean;
  error?: Error | null;
}

const BAR_THICKNESS = 10;
const SKELETON_BARS = 3;

type CountedRow = CategoryCount & { count: number };

const isCounted = (row: CategoryCount): row is CountedRow => row.count !== null;

const studiesText = (n: number) => `${n} ${n === 1 ? "study" : "studies"}`;

// ----------------------------------------------------------------------

const Breakdown = ({ totals }: { totals: CohortTotals }) => {
  const theme = useTheme();
  const [slot, setSlot] = useState<DemographicSlot>("sex");

  const total = totals.participants;
  const rows = totals.demographics[slot];

  const { counted, hidden } = useMemo(
    () => ({
      counted: rows.filter(isCounted),
      hidden: rows.filter((r) => !isCounted(r)),
    }),
    [rows],
  );

  const bars = useMemo(
    () => ({
      aria: { enabled: true },
      textStyle: {
        fontFamily: theme.typography.fontFamily,
        color: theme.palette.text.secondary,
      },
      animation: false,
      grid: {
        left: 0,
        right: 0,
        top: GRID_TOP,
        height: counted.length * ROW_HEIGHT, // exact bands; no bottom needed
        outerBoundsMode: "none", // stop ECharts 6 shrinking the grid
      },
      xAxis: { type: "value", max: total ?? undefined, show: false },
      yAxis: [
        {
          type: "category",
          inverse: true,
          data: counted.map((r) => r.label),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            inside: true,
            margin: 0,
            verticalAlign: "bottom",
            padding: [0, 0, GAP + BAR / 2, 0],
            lineHeight: LINE,
            fontSize: 14,
            color: theme.palette.text.primary,
          },
        },
        {
          type: "category",
          inverse: true,
          position: "right",
          data: counted.map((r) => {
            const n = formatCount(r.count, r.approximate);
            return total === null
              ? n
              : `{n|${n}} {pct|· ${percentOf(r.count, total)}%}`;
          }),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            inside: true,
            margin: 0,
            verticalAlign: "bottom",
            padding: [0, 0, GAP + BAR / 2, 0],
            lineHeight: LINE,
            fontSize: 14,
            rich: {
              n: { fontWeight: 600, color: theme.palette.text.primary },
              pct: { color: theme.palette.text.secondary },
            },
          },
        },
      ],
      series: [
        {
          type: "bar",
          yAxisIndex: 0,
          barWidth: BAR,
          showBackground: true,
          backgroundStyle: { color: theme.palette.grey[200], borderRadius: 4 },
          itemStyle: { color: theme.palette.primary.main, borderRadius: 4 },
          label: { show: false },
          data: counted.map((r) => r.count),
        },
      ],
    }),
    [counted, total, theme],
  );

  const footnotes = [
    ...new Map(
      hidden.map((r) => [
        r.status,
        { status: r.status, ...statusText(r.status) },
      ]),
    ).values(),
  ];

  return (
    <>
      <Tabs
        value={slot}
        onChange={(_, value: DemographicSlot) => setSlot(value)}
        variant="fullWidth"
      >
        {SLOTS.map((s) => (
          <Tab key={s.slot} value={s.slot} label={s.label} />
        ))}
      </Tabs>

      {rows.length > 0 && (
        <RowsWrap>
          {counted.length > 0 && (
            <BarArea rows={counted.length}>
              <ReactEChartsCore
                echarts={echarts}
                option={bars}
                style={ECHARTS_FILL}
              />
            </BarArea>
          )}
          {hidden.map((r) => (
            <HiddenRow
              key={r.label}
              aria-label={`${r.label}: ${statusText(r.status).message}`}
            >
              <RowHead>
                <Typography variant="body2" color="text.primary">
                  {r.label}
                </Typography>
                <StatusIcon status={r.status} />
              </RowHead>
              <EmptyTrack tone={statusText(r.status).tone} />
            </HiddenRow>
          ))}
        </RowsWrap>
      )}

      {rows.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Not reported for this cohort.
        </Typography>
      )}

      <Legend>
        {footnotes.map((t) => (
          <Fragment key={t.status ?? "unknown"}>
            <StatusIcon status={t.status} />
            <Typography variant="caption" color="text.secondary">
              <b>{t.short}:</b> {t.message}
            </Typography>
          </Fragment>
        ))}
        <LegendNote>{COUNTS_PRIVACY_NOTE}</LegendNote>
      </Legend>
    </>
  );
};

const DemographicsSkeleton = () => (
  <>
    <Tabs value="sex" variant="fullWidth">
      {SLOTS.map((s) => (
        <Tab key={s.slot} value={s.slot} label={s.label} disabled />
      ))}
    </Tabs>
    <RowsWrap role="progressbar" aria-label="Loading demographics">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <HiddenRow key={i}>
          <RowHead>
            <MutedSkeleton variant="text" width="45%" height={LINE} />
            <MutedSkeleton variant="text" width={72} height={LINE} />
          </RowHead>
          <MutedSkeleton variant="rounded" height={BAR} />
        </HiddenRow>
      ))}
    </RowsWrap>
    <Legend>
      <LegendNote>{COUNTS_PRIVACY_NOTE}</LegendNote>
    </Legend>
  </>
);

export default function Demographics({
  filteredSummary,
  isLoading = false,
  error = null,
}: Props) {
  const titleId = useId();
  const totals = useMemo(
    () => filteredSummary && cohortTotals(filteredSummary),
    [filteredSummary],
  );

  return (
    <PanelSection aria-labelledby={titleId} aria-busy={isLoading}>
      <div>
        <PanelTitle id={titleId}>Demographics</PanelTitle>
        {totals && !error && (
          <Typography variant="body2" color="text.secondary">
            {[
              totals.participants === null
                ? statusText(totals.status).message
                : `${formatCount(totals.participants, totals.approximate)} participants`,
              totals.studies !== null && studiesText(totals.studies),
            ]
              .filter(Boolean)
              .join(" · ")}
          </Typography>
        )}
        {!totals && isLoading && <MutedSkeleton variant="text" width="55%" />}
      </div>

      {error ? (
        <Alert severity="error">Couldn't load demographics.</Alert>
      ) : totals ? (
        <Breakdown totals={totals} />
      ) : isLoading ? (
        <DemographicsSkeleton />
      ) : filteredSummary === null ? (
        <EmptyState description="No summary is available for this selection." />
      ) : (
        <EmptyState description="Include a concept to see its demographic breakdown." />
      )}
    </PanelSection>
  );
}
