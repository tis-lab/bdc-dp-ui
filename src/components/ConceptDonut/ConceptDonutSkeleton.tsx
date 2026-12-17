import { MutedSkeleton } from "../LoadingSkeleton";
import { Panel } from "../Panel/Panel.styles";
import {
  ChartArea,
  Layout,
  Legend,
  SkeletonCenter,
} from "./ConceptDonut.styles";

// Eight named slices and the Other button
const LEGEND_ROWS = 9;

// ----------------------------------------------------------------------

/** A ConceptDonut's panel while its data loads: title, ring and legend. */
export default function ConceptDonutSkeleton() {
  return (
    <Panel aria-hidden>
      <MutedSkeleton variant="text" width="40%" />
      <Layout>
        <ChartArea>
          <SkeletonCenter>
            <MutedSkeleton variant="circular" width={220} height={220} />
          </SkeletonCenter>
        </ChartArea>
        <Legend>
          {Array.from({ length: LEGEND_ROWS }, (_, index) => (
            <MutedSkeleton key={index} variant="text" width="80%" />
          ))}
        </Legend>
      </Layout>
    </Panel>
  );
}
