import {
  IconButton,
  Table,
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
  ConceptCell,
  HeadCell,
  OperatorCell,
  UnitCell,
  ValueCell,
} from "./CriteriaTable.styles";
import { isMeasurement } from "../../utils/findConceptType";
import { unitsFor } from "../../hooks/useCohortSummary";
import { Clear } from "@mui/icons-material";
import { getSearchItemKey } from "../../utils/getSearchItemKey";

// Static until the middleware provides units per concept

// ----------------------------------------------------------------------

export interface Props {
  items: SearchItem[];
  onRemove: (item: SearchItem) => void;
  refinements?: Record<string, ValueRefinementValue>;
  onRefinementChange: (item: SearchItem, next: ValueRefinementValue) => void;
}

// ----------------------------------------------------------------------

export default function CriteriaTable({
  items,
  onRemove,
  refinements,
  onRefinementChange,
}: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <HeadCell>Concept</HeadCell>
            <HeadCell>Operator</HeadCell>
            <HeadCell>Value</HeadCell>
            <HeadCell>Unit</HeadCell>
            <HeadCell aria-label="Actions" />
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
                    <OperatorCell colSpan={3}>
                      <Typography variant="body2" color="text.secondary">
                        Present (value filtering not available)
                      </Typography>
                    </OperatorCell>
                  )
                ) : (
                  <OperatorCell colSpan={3}>
                    <Typography variant="body2" color="text.secondary">
                      Present
                    </Typography>
                  </OperatorCell>
                )}
                <ActionCell>
                  {isMeasurement(item) && (
                    <Tooltip title="Clear values">
                      <span
                        style={{
                          visibility: hasRefinementInput(value)
                            ? "visible"
                            : "hidden",
                        }}
                      >
                        <IconButton
                          size="small"
                          aria-label={`Clear values for ${view.label}`}
                          onClick={() => onChange(DEFAULT_VALUE_REFINEMENT)}
                        >
                          <Clear fontSize="small" />
                        </IconButton>
                      </span>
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
      </Table>
    </TableContainer>
  );
}
