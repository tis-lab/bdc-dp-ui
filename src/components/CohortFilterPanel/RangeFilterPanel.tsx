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

interface Props {
  def: RangeDef;
  onCancel: () => void;
}

export default function RangeFilterPanel({ def, onCancel }: Props) {
  const [display, setDisplay] = useState("between");
  const showMin = display !== "lte";
  const showMax = display !== "gte";

  //   TODO: move this out to a separate component
  const numberField = (key: "min" | "max", label: string) => (
    <TextField
      label={label}
      type="number"
      size="small"
      fullWidth
      placeholder={String(key === "min" ? def.lo : def.hi)}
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
        value={display}
        onChange={(_, op) => op && setDisplay(op)}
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
        {showMin && numberField("min", display === "between" ? "Min" : "Value")}
        {showMin && showMax && (
          <Typography color="text.secondary" sx={{ pt: 1 }} aria-hidden>
            -
          </Typography>
        )}
        {showMax && numberField("max", display === "between" ? "Max" : "Value")}
      </RangeFieldGroup>

      <Divider />

      <FilterActions>
        <Button size="small">Clear filter</Button>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="contained">Apply</Button>
        </Stack>
      </FilterActions>
    </FilterPanel>
  );
}
