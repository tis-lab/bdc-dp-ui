import { useId, type ReactNode } from "react";
import { Chip, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ConceptCard from "../ConceptCard";
import {
  getSearchItemKey,
  type SearchItem,
} from "../../api/graphql/queries/resolveTerms";
import {
  CriteriaList,
  CriteriaSectionRoot,
  SectionHeader,
} from "./CriteriaSection.styles";
import { ValueRefinementValue } from "../Refinement/ValueRefinement";

// ----------------------------------------------------------------------

export interface Props {
  title: string;
  emptyText: string;
  items: SearchItem[];
  onRemove: (item: SearchItem) => void;
  /** Controls for this section, shown under its header. */
  children?: ReactNode;
  showRefinement?: boolean;
  refinements?: Record<string, ValueRefinementValue>;
  onRefinementChange?: (item: SearchItem, next: ValueRefinementValue) => void;
}

// ----------------------------------------------------------------------

export default function CriteriaSection({
  title,
  emptyText,
  items,
  onRemove,
  children,
  showRefinement = false,
  refinements,
  onRefinementChange,
}: Props) {
  const titleId = useId();
  const actions = [
    {
      label: "Remove",
      icon: <DeleteOutlineIcon fontSize="small" />,
      onClick: onRemove,
    },
  ];

  return (
    <CriteriaSectionRoot aria-labelledby={titleId}>
      <SectionHeader>
        <Typography id={titleId} component="h3" variant="overline">
          {title}
        </Typography>
        <Chip label={items.length} size="small" />
      </SectionHeader>

      {children}

      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {emptyText}
        </Typography>
      ) : (
        <CriteriaList>
          {items.map((item, i) => {
            const key = getSearchItemKey(item);
            return (
              <ConceptCard
                key={key}
                concept={item}
                isFirst={i === 0}
                isLast={i === items.length - 1}
                actions={actions}
                compact
                showRefinement={showRefinement}
                refinementValue={refinements?.[key]}
                onRefinementChange={
                  onRefinementChange &&
                  ((next) => onRefinementChange(item, next))
                }
              />
            );
          })}
        </CriteriaList>
      )}
    </CriteriaSectionRoot>
  );
}
