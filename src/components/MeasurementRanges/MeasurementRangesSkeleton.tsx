import { MutedSkeleton } from "../LoadingSkeleton";
import { Panel } from "../Panel/Panel.styles";
import {
  SkeletonArea,
  SkeletonBars,
  SkeletonRow,
} from "./MeasurementRanges.styles";

// Placeholder rows; the real count is known only once data loads
const ROWS = 6;
const BAR_WIDTHS = ["55%", "70%", "72%", "45%"];

// ----------------------------------------------------------------------

/** The measurements panel while its data loads: a label and bars per row. */
export default function MeasurementRangesSkeleton() {
  return (
    <Panel aria-hidden>
      <MutedSkeleton variant="text" width="20%" />
      <SkeletonArea rows={ROWS} bars={BAR_WIDTHS.length}>
        {Array.from({ length: ROWS }, (_, i) => (
          <SkeletonRow key={i}>
            <MutedSkeleton variant="text" width={140} />
            <SkeletonBars>
              {BAR_WIDTHS.map((width) => (
                <MutedSkeleton
                  key={width}
                  variant="rounded"
                  width={width}
                  height={8}
                />
              ))}
            </SkeletonBars>
          </SkeletonRow>
        ))}
      </SkeletonArea>
    </Panel>
  );
}
