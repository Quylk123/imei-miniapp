import { IMEI_BADGE, type IMEIStatus } from "@/types";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_COLORS: Record<BadgeTone, { textColor: string; bgColor: string }> = {
  success: { textColor: "#15613C", bgColor: "#E4F5EB" },
  warning: { textColor: "#8C3707", bgColor: "#FFF1E4" },
  danger: { textColor: "#A6262F", bgColor: "#FDEBEA" },
  info: { textColor: "#073775", bgColor: "#E7F2FF" },
  neutral: { textColor: "#53647C", bgColor: "#E9EFF6" },
};

interface Props {
  status: IMEIStatus;
  /** Override label, ví dụ "Còn 12 ngày" */
  label?: string;
  /** Override màu ngữ nghĩa VT88 theo mức độ khẩn cấp */
  tone?: BadgeTone;
}

export default function StatusBadge({ status, label, tone }: Props) {
  const baseMeta = IMEI_BADGE[status];
  const palette = tone ? TONE_COLORS[tone] : baseMeta;
  return (
    <span
      className="inline-flex items-center whitespace-nowrap text-[11px] leading-[1.35] font-semibold rounded-full px-[10px] py-[4px]"
      style={{ color: palette.textColor, backgroundColor: palette.bgColor }}
    >
      {label ?? baseMeta.label}
    </span>
  );
}
