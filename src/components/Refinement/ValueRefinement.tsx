import { MenuItem, Stack, TextField, Typography } from "@mui/material";
import { NumberField, RangeAnd } from "./ValueRefinement.styles";

export type ValueOp = "eq" | "gt" | "gte" | "lt" | "lte" | "between";
export type ValueRefinementValue = {
  kind: "value";
  op: ValueOp | null;
  value: number | null;
  upperValue: number | null;
  unit: string | null;
};

export const DEFAULT_VALUE_REFINEMENT: ValueRefinementValue = {
  kind: "value",
  op: null,
  value: null,
  upperValue: null,
  unit: null,
};

const OPS: { value: ValueOp; label: string }[] = [
  { value: "eq", label: "=" },
  { value: "gt", label: ">" },
  { value: "gte", label: "≥" },
  { value: "lt", label: "<" },
  { value: "lte", label: "≤" },
  { value: "between", label: "between" },
];

const toNumber = (s: string): number | null =>
  s.trim() === "" ? null : Number(s);

export const hasRefinementInput = (r: ValueRefinementValue): boolean =>
  r.op != null || r.value != null || r.upperValue != null || r.unit != null;

export type RefinementState = "empty" | "incomplete" | "invalid" | "complete";

export const refinementState = (
  r: ValueRefinementValue | undefined,
  units: string[],
): RefinementState => {
  if (!r || !hasRefinementInput(r)) return "empty";
  if (
    r.op === "between" &&
    r.value != null &&
    r.upperValue != null &&
    r.upperValue < r.value
  )
    return "invalid";
  const unit = r.unit ?? (units.length === 1 ? units[0] : null);
  if (r.op == null || r.value == null || unit == null) return "incomplete";
  if (r.op === "between" && r.upperValue == null) return "incomplete";
  return "complete";
};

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
      value={value.op ?? ""}
      onChange={(e) =>
        onChange({ ...value, op: (e.target.value || null) as ValueOp | null })
      }
      slotProps={{
        htmlInput: { "aria-label": "Comparison" },
        select: {
          displayEmpty: true,
          renderValue: (v) =>
            v ? (
              OPS.find((o) => o.value === v)?.label
            ) : (
              <Typography
                component="span"
                variant="body2"
                color="text.disabled"
              >
                Select
              </Typography>
            ),
        },
      }}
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
  const between = value.op === "between";
  const invalidRange = refinementState(value, []) === "invalid";

  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <NumberField
        size="small"
        type="number"
        placeholder={between ? "Min" : "Enter value"}
        fullWidth
        value={value.value ?? ""}
        onChange={(e) =>
          onChange({ ...value, value: toNumber(e.target.value) })
        }
        slotProps={{
          htmlInput: {
            "aria-label": between ? "Minimum value" : "Value",
            step: "any",
          },
        }}
      />
      {between && (
        <>
          <RangeAnd variant="body2" color="text.secondary" aria-hidden>
            and
          </RangeAnd>
          <NumberField
            size="small"
            type="number"
            placeholder="Max"
            fullWidth
            error={invalidRange}
            value={value.upperValue ?? ""}
            onChange={(e) =>
              onChange({ ...value, upperValue: toNumber(e.target.value) })
            }
            slotProps={{
              htmlInput: { "aria-label": "Maximum value", step: "any" },
            }}
          />
        </>
      )}
    </Stack>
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
      onChange={(e) => onChange({ ...value, unit: e.target.value || null })}
      slotProps={{
        htmlInput: { "aria-label": "Unit" },
        select: {
          displayEmpty: true,
          renderValue: (v) =>
            v ? (
              String(v)
            ) : (
              <Typography
                component="span"
                variant="body2"
                color="text.disabled"
              >
                Select
              </Typography>
            ),
        },
      }}
    >
      {units.map((u) => (
        <MenuItem key={u} value={u}>
          {u}
        </MenuItem>
      ))}
    </TextField>
  );
}
