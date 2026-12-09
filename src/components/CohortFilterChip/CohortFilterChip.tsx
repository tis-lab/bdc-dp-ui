import { type ChipProps } from "@mui/material";
import { ChipTitle, ChipValue, StyledChip } from "./CohortFilterChip.styles";

type Props = {
  label: string;
  value?: string;
  isOpen?: boolean;
} & Pick<ChipProps, "onClick" | "onDelete" | "aria-haspopup" | "aria-expanded">;

export default function CohortFilterChip({
  label,
  value,
  isOpen = false,
  ...rest
}: Props) {
  const applied = Boolean(value);
  return (
    <StyledChip
      variant="outlined"
      isOpen={isOpen}
      applied={applied}
      label={
        applied ? (
          <>
            <ChipTitle>{label}</ChipTitle> <ChipValue>{value}</ChipValue>
          </>
        ) : (
          `+ ${label}`
        )
      }
      {...rest}
    />
  );
}
