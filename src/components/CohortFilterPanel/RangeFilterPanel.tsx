import {
  Button,
  Divider,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { RangeDef } from "../AdditionalFilters/AdditionalFilters";
import { useState } from "react";
import {
  FilterActions,
  FilterPanel,
  RangeFieldGroup,
} from "./CohortFilterPanel.styles";

type RangeOp = "between" | "gte" | "lte";

export type RangeValue = {
  op: RangeOp;
  min: number | null;
  max: number | null;
};

interface Props {
  def: RangeDef;
  initial?: RangeValue;
  canClear: boolean;
  onApply: (v: RangeValue) => void;
  onClear: () => void;
  onCancel: () => void;
}

export default function RangeFilterPanel({
  def,
  initial,
  canClear,
  onApply,
  onClear,
  onCancel,
}: Props) {
  const [op, setOp] = useState(initial?.op ?? "between");
  const [min, setMin] = useState(
    initial?.min != null ? String(initial.min) : "",
  );
  const [max, setMax] = useState(
    initial?.max != null ? String(initial.max) : "",
  );

  const needMin = op !== "lte";
  const needMax = op !== "gte";
  const invalid =
    (needMin && min === "") ||
    (needMax && max === "") ||
    (needMin && needMax && Number(min) > Number(max));

  const apply = () => {
    if (invalid) return;
    onApply({
      op,
      min: needMin ? Number(min) : null,
      max: needMax ? Number(max) : null,
    });
  };

  const numberField = (key: "min" | "max", label: string) => (
    <TextField
      label={label}
      type="number"
      size="small"
      fullWidth
      placeholder={String(key === "min" ? def.lo : def.hi)}
      value={key === "min" ? min : max}
      onChange={(e) =>
        key === "min" ? setMin(e.target.value) : setMax(e.target.value)
      }
    />
  );

  return (
    <FilterPanel>
      <Typography variant="subtitle1">{def.label}</Typography>

      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        color="primary"
        value={op}
        onChange={(_, operator) => operator && setOp(operator)}
        aria-label="Comparison"
      >
        <ToggleButton value="between">Between</ToggleButton>
        <ToggleButton value="gte" disabled>
          At least (≥)
        </ToggleButton>
        <ToggleButton value="lte" disabled>
          At most (≤)
        </ToggleButton>
      </ToggleButtonGroup>

      <RangeFieldGroup>
        {needMin && numberField("min", op === "between" ? "Min" : "Value")}
        {needMin && needMax && (
          <Typography color="text.secondary" sx={{ pt: 1 }} aria-hidden>
            -
          </Typography>
        )}
        {needMax && numberField("max", op === "between" ? "Max" : "Value")}
      </RangeFieldGroup>

      <Divider />

      <FilterActions>
        <Button size="small" onClick={onClear} disabled={!canClear}>
          Clear filter
        </Button>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="contained" onClick={apply} disabled={invalid}>
            Apply
          </Button>
        </Stack>
      </FilterActions>
    </FilterPanel>
  );
}
