import PageHeader from "../components/PageHeader";
import { PageContainer } from "../components/PageContainer/PageContainer.styles";
import { useId } from "react";

export default function Refinement() {
  const titleId = useId();

  return (
    <PageContainer>
      <PageHeader
        id={titleId}
        title="Refine Cohort"
        subtitle="Set operators and values for each criterion"
      />
    </PageContainer>
  );
}
