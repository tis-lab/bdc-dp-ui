import { useId, type ReactNode } from "react";
import { Chip, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ConceptCard from "../ConceptCard";
import CriteriaTable, { Selection } from "../CriteriaTable";
import { type SearchItem } from "../../api/graphql/queries/resolveTerms";
import {
  CriteriaList,
  CriteriaSectionRoot,
  RefinementEmpty,
  RefinementSectionHeader,
  RefinementSectionRoot,
  SectionHeader,
} from "./CriteriaSection.styles";
import type { ValueRefinementValue } from "../Refinement/ValueRefinement";
import { getSearchItemKey } from "../../utils/searchItem";

// ----------------------------------------------------------------------

export interface Props {
  title: string;
  emptyText: string;
  items: SearchItem[];
  onRemove: (item: SearchItem) => void;
  /** Controls for this section, shown under its header. */
  children?: ReactNode;
  /** Renders the items as a table of operator, value and unit fields. */
  showRefinement?: boolean;
  refinements?: Record<string, ValueRefinementValue>;
  onRefinementChange?: (item: SearchItem, next: ValueRefinementValue) => void;
  selection: Selection;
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
  selection,
}: Props) {
  const titleId = useId();

  const empty = (
    <Typography variant="body2" color="text.secondary">
      {emptyText}
    </Typography>
  );

  if (showRefinement && onRefinementChange) {
    return (
      <RefinementSectionRoot aria-labelledby={titleId}>
        <RefinementSectionHeader>
          <SectionHeader>
            <Typography id={titleId} component="h3" variant="subtitle2">
              {title}
            </Typography>
            <Chip label={items.length} size="small" />
          </SectionHeader>
          {children}
        </RefinementSectionHeader>

        {items.length === 0 ? (
          <RefinementEmpty>{empty}</RefinementEmpty>
        ) : (
          <CriteriaTable
            items={items}
            onRemove={onRemove}
            refinements={refinements}
            onRefinementChange={onRefinementChange}
            selection={selection}
          />
        )}
      </RefinementSectionRoot>
    );
  }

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
        empty
      ) : (
        <CriteriaList>
          {items.map((item, i) => (
            <ConceptCard
              key={getSearchItemKey(item)}
              concept={item}
              isFirst={i === 0}
              isLast={i === items.length - 1}
              actions={actions}
              compact
            />
          ))}
        </CriteriaList>
      )}
    </CriteriaSectionRoot>
  );
}
