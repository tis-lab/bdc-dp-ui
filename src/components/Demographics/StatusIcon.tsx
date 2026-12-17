import LockOutlined from "@mui/icons-material/LockOutlined";
import DataUsageOutlined from "@mui/icons-material/DataUsageOutlined";
import { CountStatus } from "../../api/graphql/schema";
import { statusText } from "../../utils/summary";
import { IconBadge, Tone } from "./StatusIcon.styles";

const ICONS: Record<Tone, typeof LockOutlined> = {
  warning: DataUsageOutlined,
  neutral: LockOutlined,
};

export default function StatusIcon({ status }: { status: CountStatus | null }) {
  const t = statusText(status);
  const Icon = ICONS[t.tone];

  return (
    <IconBadge tone={t.tone} role="img" aria-label={t.short}>
      <Icon aria-hidden />
    </IconBadge>
  );
}
