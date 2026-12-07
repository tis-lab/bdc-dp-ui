import { useId } from "react";
import { PanelTitle } from "../Panel/Panel.styles";
import { Sections } from "./CohortDefinitions.styles";
import CriteriaSection from "../CriteriaSection";
import { Criteria, CriteriaKind } from "../../hooks/useCohortSummary";
import { SearchItem } from "../../api/graphql/queries/resolveTerms";
import { CriteriaPanel } from "../CohortCriteria/CohortCriteria.styles";

export interface Props {
  criteria: Criteria;
  onRemove: (kind: CriteriaKind) => (item: SearchItem) => void;
}

export default function CohortDefinitions({ criteria, onRemove }: Props) {
  const titleId = useId();

  return (
    <CriteriaPanel as="section" aria-labelledby={titleId}>
      <PanelTitle id={titleId}>Cohort Definition</PanelTitle>
      <Sections>
        <CriteriaSection
          title="Include"
          emptyText="No inclusion criteria added"
          items={criteria.include}
          onRemove={onRemove("include")}
        />
        <CriteriaSection
          title="Exclude"
          emptyText="No exclusion criteria added"
          items={criteria.exclude}
          onRemove={onRemove("exclude")}
        />
      </Sections>
    </CriteriaPanel>
  );
}
