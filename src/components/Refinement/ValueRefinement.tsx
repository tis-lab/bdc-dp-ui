import { MenuItem, Stack, TextField, Typography } from "@mui/material";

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

type Props = {
  value: ValueRefinementValue;
  units: string[];
  onChange: (next: ValueRefinementValue) => void;
};

export default function ValueRefinement({ value, units, onChange }: Props) {
  const setValue = (patch: Partial<ValueRefinementValue>) =>
    onChange({ ...value, ...patch });

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}
    >
      <TextField
        select
        size="small"
        value={value.op}
        onChange={(e) => {
          const op = e.target.value as ValueOp;
          setValue({ op });
        }}
        slotProps={{ htmlInput: { "aria-label": "Comparison" } }}
        sx={{ minWidth: 72 }}
      >
        {OPS.map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        size="small"
        type="number"
        placeholder="Value"
        value={value.value ?? ""}
        onChange={(e) => setValue({ value: toNumber(e.target.value) })}
        slotProps={{
          htmlInput: {
            "aria-label": "Value",
            step: "any",
          },
        }}
        sx={{ width: 100 }}
      />

      {units.length > 1 ? (
        <TextField
          select
          size="small"
          value={value.unit ?? ""}
          onChange={(e) => setValue({ unit: e.target.value })}
          slotProps={{ htmlInput: { "aria-label": "Unit" } }}
          sx={{ minWidth: 100 }}
        >
          {units.map((u) => (
            <MenuItem key={u} value={u}>
              {u}
            </MenuItem>
          ))}
        </TextField>
      ) : units.length === 1 ? (
        <Typography variant="body2" color="text.secondary">
          {units[0]}
        </Typography>
      ) : null}
    </Stack>
  );
}
