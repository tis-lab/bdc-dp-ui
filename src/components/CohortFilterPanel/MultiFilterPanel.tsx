import {
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { MultiDef } from "../AdditionalFilters/AdditionalFilters";
import {
  FilterActions,
  FilterPanel,
  MultiFormGroup,
} from "./CohortFilterPanel.styles";
import { CriteriaKind } from "../../hooks/useCohortSummary";
import { useState } from "react";

export type MultiValue = {
  mode: CriteriaKind;
  values: string[];
};

interface Props {
  def: MultiDef;
  initial?: MultiValue;
  canClear: boolean;
  onApply: (v: MultiValue) => void;
  onClear: () => void;
  onCancel: () => void;
}

export default function MultiFilterPanel({
  def,
  initial,
  canClear,
  onApply,
  onClear,
  onCancel,
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initial?.values ?? []),
  );

  const toggle = (opt: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(opt)) next.delete(opt);
      else next.add(opt);
      return next;
    });

  const apply = () => {
    if (selected.size === 0) return onClear();
    onApply({
      mode: "include",
      values: def.options.filter((o) => selected.has(o)),
    });
  };

  return (
    <FilterPanel>
      <Typography variant="subtitle1">{def.label}</Typography>
      <MultiFormGroup>
        <Typography variant="caption" color="text.secondary">
          Include patients who match any of
        </Typography>
        {def.options.map((opt) => (
          <FormControlLabel
            key={opt}
            control={
              <Checkbox
                size="small"
                checked={selected.has(opt)}
                onChange={() => toggle(opt)}
              />
            }
            label={opt}
          />
        ))}
      </MultiFormGroup>

      <Divider />

      <FilterActions>
        <Typography variant="body2" color="text.secondary">
          {selected.size === 0
            ? "Nothing selected"
            : `${selected.size} selected`}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={apply}
            disabled={selected.size === 0 && !canClear}
          >
            {selected.size === 0 && canClear ? "Remove filter" : "Apply"}
          </Button>
        </Stack>
      </FilterActions>
    </FilterPanel>
  );
}
