import { useId, useMemo } from "react";
import { useTheme } from "@mui/material";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { ECHARTS_FILL, echarts } from "../../charts";
import type { ConceptCount } from "../../utils/visualizations";
import EmptyState from "../EmptyState";
import { Panel, PanelTitle } from "../Panel/Panel.styles";
import { ChartArea } from "./ConceptDonut.styles";

// ----------------------------------------------------------------------

export interface Props {
  title: string;
  /** Largest first. */
  rows: ConceptCount[];
}

// ----------------------------------------------------------------------

export default function ConceptDonut({ title, rows }: Props) {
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
      series: [
        {
          type: "pie",
          radius: ["40%", "65%"],
          itemStyle: {
            borderColor: theme.palette.background.paper,
            borderWidth: 2,
          },
          label: {
            color: theme.palette.text.primary,
            formatter: ({ name, value }: { name: string; value: number }) =>
              `${name}\n${value.toLocaleString()}`,
          },
          data: rows.map((r) => ({ name: r.label, value: r.count })),
        },
      ],
    }),
    [rows, theme],
  );

  return (
    <Panel as="section" aria-labelledby={titleId}>
      <PanelTitle id={titleId}>{title}</PanelTitle>
      {rows.length > 0 ? (
        <ChartArea>
          <ReactEChartsCore
            echarts={echarts}
            option={option}
            style={ECHARTS_FILL}
          />
        </ChartArea>
      ) : (
        <EmptyState description="No data for this cohort." />
      )}
    </Panel>
  );
}
