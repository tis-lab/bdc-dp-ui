import {
  IconButton,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { type SearchItem } from "../../api/graphql/queries/resolveTerms";
import { toCardView } from "../ConceptCard/ConceptCard";
import {
  DEFAULT_VALUE_REFINEMENT,
  hasRefinementInput,
  OperatorField,
  UnitField,
  ValueField,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";
import {
  ActionCell,
  ClearSlot,
  ConceptCell,
  CriteriaTableRoot,
  HeadCell,
  NoValueFilterIcon,
  OperatorCell,
  Presence,
  UnitCell,
  ValueCell,
} from "./CriteriaTable.styles";
import { Clear, FilterAltOffOutlined } from "@mui/icons-material";
import { getSearchItemKey, isMeasurement } from "../../utils/searchItem";
import { unitsFor } from "../../utils/criteriaToSearch";

export type Selection = "include" | "exclude";

/** What a row without a value filter matches: any record, or none at all. */
const PRESENCE_LABEL: Record<Selection, string> = {
  include: "Present",
  exclude: "NOT Present or IS (Absent or null)",
};

export const NO_VALUE_FILTER = "Value filtering not available";

// ----------------------------------------------------------------------

export interface Props {
  items: SearchItem[];
  onRemove: (item: SearchItem) => void;
  refinements?: Record<string, ValueRefinementValue>;
  onRefinementChange: (item: SearchItem, next: ValueRefinementValue) => void;
  selection?: Selection;
}

// ----------------------------------------------------------------------

function PresenceCell({
  selection,
  noValueFilter = false,
}: {
  selection: Selection;
  noValueFilter?: boolean;
}) {
  return (
    <OperatorCell colSpan={3}>
      <Presence>
        <Typography variant="body2" color="text.secondary">
          {PRESENCE_LABEL[selection]}
        </Typography>
        {noValueFilter && (
          <Tooltip title="This measurement has no units, so it can only be matched by whether it was recorded.">
            <NoValueFilterIcon
              tabIndex={0}
              role="img"
              aria-label={NO_VALUE_FILTER}
            >
              <FilterAltOffOutlined fontSize="small" aria-hidden />
            </NoValueFilterIcon>
          </Tooltip>
        )}
      </Presence>
    </OperatorCell>
  );
}

export default function CriteriaTable({
  items,
  onRemove,
  refinements,
  onRefinementChange,
  selection = "include",
}: Props) {
  return (
    <TableContainer>
      <CriteriaTableRoot size="small">
        <TableHead>
          <TableRow>
            <HeadCell column="concept">Concept</HeadCell>
            <HeadCell column="operator">Operator</HeadCell>
            <HeadCell column="value">Value</HeadCell>
            <HeadCell column="unit">Unit</HeadCell>
            <HeadCell column="actions" aria-label="Actions" />
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => {
            const key = getSearchItemKey(item);
            const view = toCardView(item);
            const value = refinements?.[key] ?? DEFAULT_VALUE_REFINEMENT;
            const onChange = (next: ValueRefinementValue) =>
              onRefinementChange(item, next);

            return (
              <TableRow key={key}>
                <ConceptCell component="th" scope="row">
                  <Typography variant="body2">{view.label}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {view.id}
                  </Typography>
                </ConceptCell>
                {isMeasurement(item) ? (
                  unitsFor(item).length > 0 ? (
                    <>
                      <OperatorCell>
                        <OperatorField value={value} onChange={onChange} />
                      </OperatorCell>
                      <ValueCell>
                        <ValueField value={value} onChange={onChange} />
                      </ValueCell>
                      <UnitCell>
                        <UnitField
                          value={value}
                          onChange={onChange}
                          units={unitsFor(item)}
                        />
                      </UnitCell>
                    </>
                  ) : (
                    <PresenceCell selection={selection} noValueFilter />
                  )
                ) : (
                  <PresenceCell selection={selection} />
                )}
                <ActionCell>
                  {isMeasurement(item) && (
                    <Tooltip title="Clear values">
                      <ClearSlot visible={hasRefinementInput(value)}>
                        <IconButton
                          size="small"
                          aria-label={`Clear values for ${view.label}`}
                          onClick={() => onChange(DEFAULT_VALUE_REFINEMENT)}
                        >
                          <Clear fontSize="small" />
                        </IconButton>
                      </ClearSlot>
                    </Tooltip>
                  )}
                  <Tooltip title="Remove">
                    <IconButton
                      size="small"
                      aria-label={`Remove ${view.label}`}
                      onClick={() => onRemove(item)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </ActionCell>
              </TableRow>
            );
          })}
        </TableBody>
      </CriteriaTableRoot>
    </TableContainer>
  );
}
