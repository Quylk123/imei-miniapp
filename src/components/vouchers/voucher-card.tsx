import { Copy, CopySuccess, TicketDiscount } from "iconsax-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { copyText } from "@/lib/clipboard";
import { formatExpiry, formatVND } from "@/lib/format";
import type { WalletVoucher } from "@/types";

export type VoucherDisplayKey =
  | "ready"
  | "upcoming"
  | "reserved"
  | "used"
  | "expired"
  | "exhausted"
  | "inactive";

export interface VoucherDisplayState {
  key: VoucherDisplayKey;
  label: string;
  badgeClass: string;
  isAvailableTab: boolean;
}

function formatDayMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

export function formatTicketValidity(voucher: WalletVoucher): {
  heading: string;
  value: string;
} {
  const startText = voucher.starts_at ? formatExpiry(voucher.starts_at) : "";
  const endText = voucher.expires_at ? formatExpiry(voucher.expires_at) : "";
  const orderSuffix =
    voucher.status === "reserved" && voucher.reserved_order_id
      ? ` · Đơn #${voucher.reserved_order_id}`
      : voucher.status === "used" && voucher.used_order_id
        ? ` · Đơn #${voucher.used_order_id}`
        : "";

  if (endText) {
    return { heading: "HẾT HẠN", value: `HSD: ${endText}${orderSuffix}` };
  }
  if (startText) {
    return { heading: "HIỆU LỰC", value: `Từ ${startText}${orderSuffix}` };
  }
  return { heading: "THỜI HẠN", value: `Không giới hạn${orderSuffix}` };
}

export function getVoucherDisplayState(
  voucher: WalletVoucher,
  now: Date = new Date(),
): VoucherDisplayState {
  if (voucher.status === "used") {
    return {
      key: "used",
      label: "Đã dùng",
      badgeClass: "bg-surface-subtle text-muted",
      isAvailableTab: false,
    };
  }

  if (voucher.status === "reserved") {
    return {
      key: "reserved",
      label: "Đang giữ cho đơn",
      badgeClass: "bg-warning-bg text-warning-text",
      isAvailableTab: true,
    };
  }

  if (!voucher.is_active) {
    return {
      key: "inactive",
      label: "Tạm dừng",
      badgeClass: "bg-surface-subtle text-muted",
      isAvailableTab: false,
    };
  }

  const nowMs = now.getTime();

  if (voucher.expires_at) {
    const expiresMs = new Date(voucher.expires_at).getTime();
    if (!Number.isNaN(expiresMs) && expiresMs <= nowMs) {
      return {
        key: "expired",
        label: "Hết hạn",
        badgeClass: "bg-danger-bg text-danger-text",
        isAvailableTab: false,
      };
    }
  }

  if (
    voucher.is_quota_exhausted ||
    (voucher.max_uses != null && voucher.used_count >= voucher.max_uses)
  ) {
    return {
      key: "exhausted",
      label: "Hết lượt",
      badgeClass: "bg-danger-bg text-danger-text",
      isAvailableTab: false,
    };
  }

  if (voucher.starts_at) {
    const startsMs = new Date(voucher.starts_at).getTime();
    if (!Number.isNaN(startsMs) && startsMs > nowMs) {
      return {
        key: "upcoming",
        label: `Dùng từ ${formatDayMonth(voucher.starts_at)}`,
        badgeClass: "bg-info-bg text-info-text",
        isAvailableTab: true,
      };
    }
  }

  return {
    key: "ready",
    label: "Khả dụng",
    badgeClass: "bg-success-bg text-success-text",
    isAvailableTab: true,
  };
}

export interface VoucherTicketShellProps {
  voucher: WalletVoucher;
  muted?: boolean;
  notchBgClass?: string;
  compact?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Khung thẻ voucher 2 cột (cuống màu trái + phần thân trắng phải + 2 rãnh khuyết tròn).
 * Dùng chung cho Ví voucher, Modal nhận voucher và Bottom Sheet chọn voucher khi thanh toán.
 */
export function VoucherTicketShell({
  voucher,
  muted = false,
  notchBgClass = "bg-canvas",
  compact = false,
  className = "",
  children,
}: VoucherTicketShellProps) {
  const isPercent = voucher.discount_type === "percent";
  const headline = isPercent
    ? `Giảm ${Number(voucher.discount_value) || 0}%`
    : `Giảm ${formatVND(voucher.discount_value)}`;
  const subline =
    isPercent && voucher.max_discount != null
      ? `Tối đa ${formatVND(voucher.max_discount)}`
      : voucher.scope === "product"
        ? "1 sản phẩm"
        : "Toàn cửa hàng";

  return (
    <div
      className={`relative flex overflow-hidden rounded-[18px] bg-surface border border-hairline-soft shadow-[0_2px_12px_rgba(16,39,71,0.06)] ${
        muted ? "opacity-80" : ""
      } ${className}`}
    >
      {/* Cuống vé màu bên trái */}
      <div
        className={`w-[112px] shrink-0 relative flex flex-col items-center justify-center px-2.5 ${
          compact ? "py-3" : "py-4"
        } text-center text-white border-r-2 border-dashed border-white/60 ${
          muted
            ? "bg-gradient-to-br from-[#98A7BD] to-[#7B8BA3]"
            : "bg-gradient-to-br from-[#1677FF] via-[#0E63E8] to-[#0754BF]"
        }`}
        style={{
          backgroundImage: muted
            ? "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(135deg, #98A7BD 0%, #7B8BA3 100%)"
            : "radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(135deg, #1677FF 0%, #0E63E8 50%, #0754BF 100%)",
          backgroundSize: "10px 10px, 100% 100%",
        }}
      >
        <span className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center mb-2 shrink-0">
          <TicketDiscount size={22} variant="Bold" className="text-white" />
        </span>
        <div
          className={`font-extrabold leading-tight tracking-[-0.2px] break-words ${
            isPercent ? "text-[15px]" : "text-[14px]"
          }`}
        >
          {headline}
        </div>
        <div className="text-[11px] leading-[1.3] text-white/90 mt-1 line-clamp-2">
          {subline}
        </div>
      </div>

      {/* 2 rãnh khuyết tròn trên đường xé vé */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-[104px] -top-2 w-4 h-4 rounded-full border border-hairline-soft/70 z-10 ${notchBgClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-[104px] -bottom-2 w-4 h-4 rounded-full border border-hairline-soft/70 z-10 ${notchBgClass}`}
      />

      {/* Phần thân trắng bên phải */}
      <div
        className={`flex-1 min-w-0 bg-surface flex flex-col justify-between gap-2 ${
          compact ? "p-3" : "p-3.5"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

interface Props {
  voucher: WalletVoucher;
  onUseNow?: (voucher: WalletVoucher) => void;
  compact?: boolean;
  notchBgClass?: string;
}

export default function VoucherCard({
  voucher,
  onUseNow,
  compact = false,
  notchBgClass = "bg-canvas",
}: Props) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const display = getVoucherDisplayState(voucher);
  const isReady = display.key === "ready";
  const isMuted = !display.isAvailableTab;
  const scopeText =
    voucher.description ||
    (voucher.scope === "product"
      ? `Áp dụng: ${voucher.product_name ?? "Sản phẩm chỉ định"}`
      : "Áp dụng toàn cửa hàng");
  const validity = formatTicketValidity(voucher);

  const handleCopy = async () => {
    const ok = await copyText(voucher.code);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  const handleUseNow = () => {
    if (onUseNow) {
      onUseNow(voucher);
      return;
    }
    if (voucher.scope === "product" && voucher.product_id) {
      navigate(`/products/${voucher.product_id}`);
      return;
    }
    navigate("/");
  };

  return (
    <article>
      <VoucherTicketShell
        voucher={voucher}
        muted={isMuted}
        compact={compact}
        notchBgClass={notchBgClass}
      >
        {/* Hàng trên: Tên voucher + nút copy mã */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] leading-[1.3] font-bold text-ink line-clamp-1 flex-1 min-w-0">
              {voucher.name}
            </h3>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Sao chép mã ${voucher.code}`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] text-[11px] font-semibold transition-colors active:opacity-75 shrink-0 ${
                copied
                  ? "bg-success-bg text-success-text"
                  : "bg-surface-subtle text-ink"
              }`}
            >
              <span className="font-mono font-bold tracking-wide">
                {copied ? "Đã chép" : voucher.code}
              </span>
              {copied ? (
                <CopySuccess size={12} variant="Bold" className="shrink-0" />
              ) : (
                <Copy size={12} variant="Linear" className="text-muted shrink-0" />
              )}
            </button>
          </div>

          <p className="text-[12px] text-muted mt-1 line-clamp-1 leading-[1.4]">
            {scopeText}
          </p>
          <div className="text-[12px] text-muted-soft mt-0.5 tabular-nums">
            Đơn tối thiểu: {formatVND(voucher.min_order_amount)}
          </div>
        </div>

        {/* Hàng đáy: Thời hạn & nút Dùng ngay / trạng thái */}
        <div className="flex items-end justify-between gap-2 pt-1.5">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold tracking-wider text-muted-soft uppercase">
              {validity.heading}
            </div>
            <div className="text-[12px] font-medium text-muted tabular-nums truncate">
              {validity.value}
            </div>
          </div>

          {isReady ? (
            <button
              type="button"
              onClick={handleUseNow}
              className="h-8 px-4 rounded-full bg-brand text-white text-[12px] font-bold active:opacity-85 transition-opacity shrink-0"
            >
              Dùng ngay
            </button>
          ) : (
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${display.badgeClass}`}
            >
              {display.label}
            </span>
          )}
        </div>
      </VoucherTicketShell>
    </article>
  );
}
