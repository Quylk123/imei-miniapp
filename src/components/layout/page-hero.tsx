import type { ReactNode } from "react";

const ZALO_ACTION_RESERVED = 96;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

interface Props {
  /** Hàng tiêu đề — VT88 20px Bold. Để trống nếu hero chỉ chứa leading/children. */
  title?: ReactNode;
  /** Dòng phụ dưới title. */
  subtitle?: ReactNode;
  /** Slot trái cùng hàng với title (vd logo brand hoặc nút back). */
  leading?: ReactNode;
  /** Slot phải cùng hàng với title (vd nút tìm kiếm tròn). */
  trailing?: ReactNode;
  /** Hàng dưới title (search pill, filter chips…). */
  children?: ReactNode;
  /** Loại bỏ padding bottom mặc định (12px). */
  flush?: boolean;
  /** Variant nền header: surface (#FFFFFF) hoặc brand (#073775). */
  variant?: "surface" | "brand";
}

export default function PageHero({
  title,
  subtitle,
  leading,
  trailing,
  children,
  flush,
  variant = "surface",
}: Props) {
  const isBrand = variant === "brand";

  return (
    <header
      className={
        `sticky top-0 z-20 shrink-0 ${
          isBrand
            ? "bg-brand-strong text-white"
            : "bg-surface text-ink border-b border-hairline-soft"
        }`
      }
      style={{
        paddingTop: SAFE_TOP,
        paddingRight: `${ZALO_ACTION_RESERVED}px`,
        paddingLeft: 16,
        paddingBottom: flush ? 0 : 12,
      }}
    >
      {(leading || title || trailing) && (
        <div
          className="flex items-center gap-sm"
          style={trailing || leading ? { minHeight: 44 } : undefined}
        >
          {leading && <div className="shrink-0">{leading}</div>}
          {title ? (
            <h1
              className={`flex-1 min-w-0 text-[20px] leading-[1.3] font-bold tracking-[-0.2px] truncate ${
                isBrand ? "text-white" : "text-ink"
              }`}
            >
              {title}
            </h1>
          ) : (
            <div className="flex-1 min-w-0" />
          )}
          {trailing && <div className="shrink-0">{trailing}</div>}
        </div>
      )}
      {subtitle && (
        <p
          className={`mt-xxs text-[13px] leading-[1.4] ${
            isBrand ? "text-white/80" : "text-muted"
          }`}
        >
          {subtitle}
        </p>
      )}
      {children && <div className={leading || title || subtitle ? "mt-md" : ""}>{children}</div>}
    </header>
  );
}
