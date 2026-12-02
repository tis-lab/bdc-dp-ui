import { type ChipProps } from "@mui/material";
import { StyledChip } from "./CohortFilterChip.styles";

type Props = {
  label: string;
  isOpen?: boolean;
} & Pick<ChipProps, "onClick" | "onDelete" | "aria-haspopup" | "aria-expanded">;

export default function CohortFilterChip({
  label,
  isOpen = false,
  ...rest
}: Props) {
  return (
    <StyledChip
      label={label}
      variant={isOpen ? "filled" : "outlined"}
      {...rest}
    />
  );
}
