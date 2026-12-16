import { Box, Tooltip } from "@mui/material";
import LockOutlined from "@mui/icons-material/LockOutlined";
import DataUsageOutlined from "@mui/icons-material/DataUsageOutlined";
import { CountStatus } from "../../api/graphql/schema";
import { statusText } from "../../utils/summary";

const TONE = {
  warning: { bg: "#FFF1E0", fg: "#8A4500", Icon: DataUsageOutlined },
  neutral: { bg: "#EDEFF0", fg: "#3D4551", Icon: LockOutlined },
} as const;

export default function StatusIcon({
  status,
  tooltip = true,
}: {
  status: CountStatus | null;
  tooltip?: boolean;
}) {
  const t = statusText(status);
  const { bg, fg, Icon } = TONE[t.tone];
  const icon = (
    <Box
      component="span"
      role="img"
      aria-label={t.short}
      sx={{
        flexShrink: 0,
        width: 24,
        height: 24,
        borderRadius: "50%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: bg,
        color: fg,
      }}
    >
      <Icon sx={{ fontSize: 16 }} aria-hidden />
    </Box>
  );
  return tooltip ? <Tooltip title={t.message}>{icon}</Tooltip> : icon;
}
