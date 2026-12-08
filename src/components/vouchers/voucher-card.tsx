import { Copy, CopySuccess, TicketDiscount } from "iconsax-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";
import { formatExpiry } from "@/lib/format";
import { formatVoucherBenefit, formatVoucherCondition } from "@/lib/voucher";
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

function formatValidityRange(voucher: WalletVoucher): string {
  const startText = voucher.starts_at ? formatExpiry(voucher.starts_at) : "";
  const endText = voucher.expires_at ? formatExpiry(voucher.expires_at) : "";
  if (startText && endText) return `Hiệu lực: ${startText} – ${endText}`;
  if (endText) return `HSD: ${endText}`;
  if (startText) return `Áp dụng từ ${startText}`;
  return "Không giới hạn thời gian";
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

interface Props {
  voucher: WalletVoucher;
  onUseNow?: (voucher: WalletVoucher) => void;
  compact?: boolean;
}

export default function VoucherCard({ voucher, onUseNow, compact = false }: Props) {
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
  const scopeLabel =
    voucher.scope === "product"
      ? voucher.product_name ?? "Sản phẩm chỉ định"
      : "Toàn cửa hàng";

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
    <article
      className={`bg-surface rounded-[18px] border border-hairline-soft shadow-card ${
        compact ? "p-3.5" : "p-4"
      } ${isMuted ? "opacity-75" : ""}`}
    >
      {/* Top row: Scope pill + Status chip */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold max-w-[60%] truncate ${
            voucher.scope === "product"
              ? "bg-accent-soft text-accent-dark"
              : "bg-brand-soft text-brand"
          }`}
        >
          <TicketDiscount size={13} variant="Linear" className="shrink-0" />
          <span className="truncate">{scopeLabel}</span>
        </span>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${display.badgeClass}`}
        >
          {display.label}
        </span>
      </div>

      {/* Main offer & condition */}
      <div className={compact ? "mt-2.5" : "mt-3"}>
        <div
          className={`font-bold leading-[1.25] tracking-[-0.2px] ${
            compact ? "text-[16px]" : "text-[18px]"
          } ${isMuted ? "text-ink" : "text-brand"}`}
        >
          {formatVoucherBenefit(voucher)}
        </div>
        <h3 className="text-[14px] font-semibold text-ink mt-0.5 line-clamp-1">
          {voucher.name}
        </h3>
        <p className="text-[12px] text-muted mt-1 leading-[1.45]">
          {formatVoucherCondition(voucher)}
        </p>
        {!compact && voucher.description && (
          <p className="text-[12px] text-muted-soft mt-1 line-clamp-2 leading-[1.4]">
            {voucher.description}
          </p>
        )}
        <div className="text-[11px] text-muted-soft mt-1.5 tabular-nums">
          {formatValidityRange(voucher)}
          {display.key === "reserved" && voucher.reserved_order_id
            ? ` · Đơn #${voucher.reserved_order_id}`
            : ""}
          {display.key === "used" && voucher.used_order_id
            ? ` · Đơn #${voucher.used_order_id}`
            : ""}
        </div>
      </div>

      {/* Footer: Tap-to-copy code + Dùng ngay CTA */}
      <div className="mt-3 pt-3 border-t border-dashed border-hairline-soft flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Sao chép mã ${voucher.code}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12px] font-semibold transition-colors active:opacity-75 ${
            copied
              ? "bg-success-bg text-success-text"
              : "bg-surface-subtle text-ink"
          }`}
        >
          <span className="font-mono font-bold tracking-wide">{voucher.code}</span>
          {copied ? (
            <>
              <CopySuccess size={14} variant="Bold" className="shrink-0" />
              <span>Đã chép</span>
            </>
          ) : (
            <Copy size={14} variant="Linear" className="text-muted shrink-0" />
          )}
        </button>

        {isReady && (
          <Button size="xs" onClick={handleUseNow} className="shrink-0">
            Dùng ngay
          </Button>
        )}
      </div>
    </article>
  );
}
