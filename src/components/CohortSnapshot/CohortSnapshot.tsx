import { useId, useMemo } from "react";
import { Alert, AlertTitle, Typography, useTheme } from "@mui/material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, echarts } from "../../charts";
import {
  cohortTotals,
  COUNTS_PRIVACY_NOTE,
  formatCount,
  isApproximate,
  statusText,
} from "../../utils/summary";
import { MutedSkeleton } from "../LoadingSkeleton";
import { PanelSection, PanelTitle } from "../Panel/Panel.styles";
import {
  DONUT_SIZE,
  Donut,
  DonutCaption,
  DonutCenter,
  SnapshotFooter,
} from "./CohortSnapshot.styles";
import { CountMode } from "../../api/graphql/schema";
import { CohortSummaryResult } from "../../api/graphql/queries/cohortSummary";

// ----------------------------------------------------------------------

export interface Props {
  /** Summary for the current criteria; absent shows the available total. */
  filteredSummary?: CohortSummaryResult | null;
  /** null when unavailable. */
  availableTotal: { count: number; mode: CountMode | null } | null;
  /** First load only. */
  isLoading?: boolean;
  error?: Error | null;
}

// ----------------------------------------------------------------------

export default function CohortSnapshot({
  filteredSummary,
  availableTotal,
  isLoading = false,
  error = null,
}: Props) {
  const titleId = useId();
  const theme = useTheme();

  const totals = filteredSummary && cohortTotals(filteredSummary);
  const noMatch = filteredSummary === null;

  const availableCount = availableTotal?.count ?? null;
  const availableApproximate = isApproximate(availableTotal?.mode ?? null);

  const cohortCount = noMatch
    ? null
    : totals
      ? totals.participants
      : availableCount;
  const cohortApproximate = totals ? totals.approximate : availableApproximate;
  const cohortStatus = totals ? totals.status : null;

  const donut = useMemo(
    () => ({
      series: [
        {
          type: "pie",
          radius: ["82%", "100%"],
          startAngle: 90,
          stillShowZeroSum: false,
          silent: true,
          animation: false,
          label: { show: false },
          data: [
            {
              name: "In cohort",
              value: availableTotal === null ? 0 : (cohortCount ?? 0),
              itemStyle: { color: theme.palette.primary.main },
            },
            {
              name: "Not in cohort",
              value: Math.max((availableCount ?? 0) - (cohortCount ?? 0), 0),
              itemStyle: { color: theme.palette.grey[300] },
            },
          ],
        },
      ],
    }),
    [cohortCount, availableTotal, theme],
  );

  return (
    <PanelSection aria-labelledby={titleId} aria-busy={isLoading}>
      <div>
        <PanelTitle id={titleId}>Cohort Snapshot</PanelTitle>
        {filteredSummary && (
          <Typography variant="body2" color="text.secondary">
            Based on current cohort
          </Typography>
        )}
        {!filteredSummary && isLoading && (
          <MutedSkeleton variant="text" width="45%" />
        )}
      </div>

      {error ? (
        <Alert severity="error">
          <AlertTitle>Couldn't load the cohort snapshot.</AlertTitle>
          {error.message}
        </Alert>
      ) : isLoading ? (
        <>
          <Donut role="progressbar" aria-label="Loading cohort snapshot">
            <DonutCenter>
              <MutedSkeleton
                variant="circular"
                width={DONUT_SIZE}
                height={DONUT_SIZE}
              />
            </DonutCenter>
          </Donut>
          <SnapshotFooter>
            <MutedSkeleton variant="text" width={80} />
          </SnapshotFooter>
          <Typography variant="caption" color="text.secondary" textAlign="left">
            {COUNTS_PRIVACY_NOTE}
          </Typography>
        </>
      ) : (
        <>
          <Donut>
            <ReactEChartsCore
              echarts={echarts}
              option={donut}
              style={ECHARTS_FILL}
            />
            <DonutCenter>
              {noMatch ? (
                <Typography variant="body1" component="p">
                  No summary for this selection
                </Typography>
              ) : cohortCount === null ? (
                <>
                  <Typography variant="h4" component="p">
                    {totals?.status === "BELOW_MIN_COUNT" && filteredSummary
                      ? `< ${filteredSummary.min_count}`
                      : "—"}
                  </Typography>
                </>
              ) : (
                <Typography variant="h4" component="p">
                  {formatCount(cohortCount, cohortApproximate)}
                </Typography>
              )}
              <DonutCaption variant="caption">
                Estimated Participants
              </DonutCaption>
              {filteredSummary && availableCount !== null && (
                <DonutCaption variant="caption" color="text.secondary">
                  of {formatCount(availableCount, availableApproximate)}{" "}
                  available
                </DonutCaption>
              )}
            </DonutCenter>
          </Donut>

          <SnapshotFooter>
            {totals && totals.studies !== null && (
              <Typography variant="body2">
                Studies: <strong>{totals.studies}</strong>
              </Typography>
            )}
            {!noMatch && cohortCount === null && (
              <Typography
                variant="body2"
                color="text.secondary"
                textAlign="center"
              >
                {statusText(cohortStatus).message}
              </Typography>
            )}
            {totals && (
              <Typography
                variant="caption"
                color="text.secondary"
                textAlign="left"
              >
                {COUNTS_PRIVACY_NOTE}
              </Typography>
            )}
          </SnapshotFooter>
        </>
      )}
    </PanelSection>
  );
}
