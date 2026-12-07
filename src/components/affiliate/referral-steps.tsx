import { Fragment } from "react";
import { Bag2, Mobile, Share, TickCircle, type IconProps } from "iconsax-react";

interface StepItem {
  Icon: React.ComponentType<IconProps>;
  variant: IconProps["variant"];
  label: string;
}

const STEPS: StepItem[] = [
  { Icon: Share, variant: "Linear", label: "Chia sẻ link hoặc mã QR" },
  // Mobile Linear trong iconsax-react bị vẽ lệch trái 3px trong viewBox 24x24; Outline căn chuẩn tâm (12, 12).
  { Icon: Mobile, variant: "Outline", label: "Bạn bè mở Mini App" },
  { Icon: Bag2, variant: "Linear", label: "Bạn bè mua sản phẩm" },
  { Icon: TickCircle, variant: "Linear", label: "Ghi nhận khi đơn đã giao" },
];

interface Props {
  animated?: boolean;
  compact?: boolean;
  className?: string;
}

function StepConnector({ heightClass }: { heightClass: string }) {
  return (
    <li
      aria-hidden="true"
      className={`flex ${heightClass} shrink-0 items-center justify-center text-brand/55`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3.5 4.25L7.25 8L3.5 11.75M9.25 4.25L13 8L9.25 11.75"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </li>
  );
}

export default function ReferralSteps({ animated = false, compact = false, className = "" }: Props) {
  const circleClass = compact ? "w-10 h-10" : "w-11 h-11";
  const connectorHeight = compact ? "h-10" : "h-11";
  const iconSize = compact ? 18 : 20;
  const textClass = compact
    ? "mt-1.5 text-[10px] leading-[1.3] font-semibold text-brand"
    : "mt-2 text-[11px] leading-[1.35] font-medium text-[#53647c]";

  return (
    <ol className={`flex items-start justify-between gap-1 ${className}`}>
      {STEPS.map(({ Icon, variant, label }, idx) => (
        <Fragment key={label}>
          <li
            style={animated ? { animationDelay: `${idx * 40}ms` } : undefined}
            className={`${animated ? "vt88-sheet-fade-up " : ""}flex-1 min-w-0 flex flex-col items-center text-center`}
          >
            <span
              className={`${circleClass} rounded-full bg-[#e7f2ff] text-[#0754bf] flex items-center justify-center shrink-0`}
            >
              <Icon size={iconSize} variant={variant} aria-hidden="true" />
            </span>
            <span className={textClass}>{label}</span>
          </li>
          {idx < STEPS.length - 1 && <StepConnector heightClass={connectorHeight} />}
        </Fragment>
      ))}
    </ol>
  );
}
