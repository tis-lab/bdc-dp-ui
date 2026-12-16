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
import {
  getSearchItemKey,
  type SearchItem,
} from "../../api/graphql/queries/resolveTerms";
import { toCardView } from "../ConceptCard/ConceptCard";
import {
  DEFAULT_VALUE_REFINEMENT,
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

// Static until the middleware provides units per concept
const UNITS = ["mg", "g"];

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
                <OperatorCell>
                  <OperatorField value={value} onChange={onChange} />
                </OperatorCell>
                <ValueCell>
                  <ValueField value={value} onChange={onChange} />
                </ValueCell>
                <UnitCell>
                  <UnitField value={value} onChange={onChange} units={UNITS} />
                </UnitCell>
                <ActionCell>
                  <Tooltip title="Remove">
                    <IconButton size="small" onClick={() => onRemove(item)}>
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
