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

  /** First problem with the entered values, or null when it can be applied. */
  const validate = (): string | null => {
    const lo = Number(min);
    const hi = Number(max);
    if ((needMin && min === "") || (needMax && max === "")) return ""; // incomplete: no message yet
    for (const [text, n] of [
      [min, lo],
      [max, hi],
    ] as const) {
      if (text === "") continue;
      if (!Number.isFinite(n)) return "Enter a number.";
      if (def.integer && !Number.isInteger(n)) return "Use whole numbers.";
      if (n < def.lo || n > def.hi)
        return `Enter a value from ${def.lo} to ${def.hi}.`;
    }
    if (needMin && needMax) {
      if (lo >= hi) return "Max must be greater than min.";
      if (def.minSpan && hi - lo < def.minSpan)
        return `Range must span at least ${def.minSpan} ${def.unit}.`;
    }
    return null;
  };

  const error = validate();
  const invalid = error !== null;

  const apply = () => {
    if (invalid) return;
    onApply({
      op,
      min: needMin ? Number(min) : null,
      max: needMax ? Number(max) : null,
    });
  };

  const changeOp = (next: RangeOp | null) => {
    if (!next || next === op) return;
    // Keep what the user typed: the single-value modes use different fields.
    if (next === "gte" && min === "") setMin(max);
    if (next === "lte" && max === "") setMax(min);
    setOp(next);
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
      error={Boolean(error)}
      slotProps={{
        htmlInput: { step: def.integer ? 1 : "any", min: def.lo, max: def.hi },
      }}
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
        onChange={(_, operator: RangeOp | null) => changeOp(operator)}
        aria-label="Comparison"
      >
        <ToggleButton value="between">Between</ToggleButton>
        <ToggleButton value="gte">At least (≥)</ToggleButton>
        <ToggleButton value="lte">At most (≤)</ToggleButton>
      </ToggleButtonGroup>

      <RangeFieldGroup>
        {needMin &&
          numberField("min", op === "between" ? "Min" : "Minimum age")}
        {needMin && needMax && (
          <Typography color="text.secondary" sx={{ pt: 1 }} aria-hidden>
            -
          </Typography>
        )}
        {needMax &&
          numberField("max", op === "between" ? "Max" : "Maximum age")}
      </RangeFieldGroup>

      {error && (
        <Typography variant="caption" color="error" role="alert">
          {error}
        </Typography>
      )}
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
