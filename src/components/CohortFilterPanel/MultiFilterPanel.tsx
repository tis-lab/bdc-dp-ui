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

interface Props {
  def: MultiDef;
  onCancel: () => void;
}

export default function MultiFilterPanel({ def, onCancel }: Props) {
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
            control={<Checkbox size="small" />}
            label={opt}
          />
        ))}
      </MultiFormGroup>

      <Divider />

      <FilterActions>
        <Typography variant="body2" color="text.secondary">
          Nothing selected
        </Typography>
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
