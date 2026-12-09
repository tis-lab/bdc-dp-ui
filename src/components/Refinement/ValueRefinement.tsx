import { MenuItem, TextField, Typography } from "@mui/material";

export type ValueOp = "gte" | "lte" | "eq" | "between";
export type ValueRefinementValue = {
  kind: "value";
  op: ValueOp;
  value: number | null;
  unit: string | null;
};

export const DEFAULT_VALUE_REFINEMENT: ValueRefinementValue = {
  kind: "value",
  op: "gte",
  value: null,
  unit: "mg",
};

const OPS: { value: ValueOp; label: string }[] = [
  { value: "gte", label: "≥" },
  { value: "lte", label: "≤" },
];

const toNumber = (s: string): number | null =>
  s.trim() === "" ? null : Number(s);

// ----------------------------------------------------------------------

/** Each field fills its container, e.g. a table cell. */
interface FieldProps {
  value: ValueRefinementValue;
  onChange: (next: ValueRefinementValue) => void;
}

export function OperatorField({ value, onChange }: FieldProps) {
  return (
    <TextField
      select
      size="small"
      fullWidth
      value={value.op}
      onChange={(e) => onChange({ ...value, op: e.target.value as ValueOp })}
      slotProps={{ htmlInput: { "aria-label": "Comparison" } }}
    >
      {OPS.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          {o.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function ValueField({ value, onChange }: FieldProps) {
  return (
    <TextField
      size="small"
      type="number"
      placeholder="Enter value"
      fullWidth
      value={value.value ?? ""}
      onChange={(e) => onChange({ ...value, value: toNumber(e.target.value) })}
      slotProps={{ htmlInput: { "aria-label": "Value", step: "any" } }}
      sx={{
        // Spinner arrows crowd out the placeholder in narrow fields
        "& input[type=number]": { MozAppearance: "textfield" },
        "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button":
          { WebkitAppearance: "none", margin: 0 },
      }}
    />
  );
}

/** A select for several units, plain text for one, nothing for none. */
export function UnitField({
  value,
  onChange,
  units,
}: FieldProps & { units: string[] }) {
  if (units.length === 0) return null;
  if (units.length === 1) {
    return (
      <Typography variant="body2" color="text.secondary">
        {units[0]}
      </Typography>
    );
  }
  return (
    <TextField
      select
      size="small"
      fullWidth
      value={value.unit ?? ""}
      onChange={(e) => onChange({ ...value, unit: e.target.value })}
      slotProps={{ htmlInput: { "aria-label": "Unit" } }}
    >
      {units.map((u) => (
        <MenuItem key={u} value={u}>
          {u}
        </MenuItem>
      ))}
    </TextField>
  );
}
