import { Gift, TicketDiscount } from "iconsax-react";
import { useEffect } from "react";

import Button from "@/components/ui/button";
import { formatExpiry } from "@/lib/format";
import { formatVoucherBenefit, formatVoucherCondition } from "@/lib/voucher";
import type { WalletVoucher } from "@/types";

interface Props {
  open: boolean;
  voucher: WalletVoucher | null;
  alreadyClaimed?: boolean;
  onClose: () => void;
  onUseNow: (voucher: WalletVoucher) => void;
}

export default function VoucherClaimedModal({
  open,
  voucher,
  alreadyClaimed = false,
  onClose,
  onUseNow,
}: Props) {
  useEffect(() => {
    if (!open || !voucher) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, voucher]);

  if (!open || !voucher) return null;

  const scopeLabel =
    voucher.scope === "product"
      ? voucher.product_name ?? "Sản phẩm chỉ định"
      : "Toàn cửa hàng";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-base">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-ink/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-claimed-title"
        className="relative w-full max-w-[356px] rounded-[24px] bg-surface border border-hairline-soft p-lg text-center shadow-float"
      >
        <div
          className={`mx-auto mb-md flex h-16 w-16 items-center justify-center rounded-full ${
            alreadyClaimed
              ? "bg-brand-soft text-brand"
              : "bg-success-bg text-success-text"
          }`}
        >
          {alreadyClaimed ? (
            <TicketDiscount size={36} variant="Bold" />
          ) : (
            <Gift size={36} variant="Bold" />
          )}
        </div>

        <h2
          id="voucher-claimed-title"
          className="text-[20px] leading-[1.3] font-bold text-ink"
        >
          {alreadyClaimed ? "Voucher đã có trong ví" : "Nhận voucher thành công!"}
        </h2>

        <p className="mt-xs text-[13px] leading-[1.5] text-muted">
          {alreadyClaimed
            ? "Mã ưu đãi này đã được lưu sẵn trong ví voucher của bạn."
            : "Ưu đãi đã được lưu vào ví voucher để bạn dùng khi đặt hàng."}
        </p>

        {/* Voucher highlight box */}
        <div className="mt-4 rounded-[16px] bg-surface-soft border border-hairline-soft p-3.5 text-left space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold truncate ${
                voucher.scope === "product"
                  ? "bg-accent-soft text-accent-dark"
                  : "bg-brand-soft text-brand"
              }`}
            >
              {scopeLabel}
            </span>
            <span className="px-2 py-0.5 rounded-[8px] bg-surface border border-hairline-soft font-mono text-[11px] font-bold text-ink shrink-0">
              {voucher.code}
            </span>
          </div>

          <div className="text-[20px] leading-[1.25] font-bold text-brand tracking-[-0.2px] pt-0.5">
            {formatVoucherBenefit(voucher)}
          </div>

          <div className="text-[14px] font-semibold text-ink line-clamp-1">
            {voucher.name}
          </div>

          <div className="text-[12px] text-muted leading-[1.4]">
            {formatVoucherCondition(voucher)}
          </div>

          {voucher.expires_at && (
            <div className="text-[11px] text-muted-soft tabular-nums">
              HSD: {formatExpiry(voucher.expires_at)}
            </div>
          )}
        </div>

        <div className="mt-lg space-y-sm">
          <Button fullWidth onClick={() => onUseNow(voucher)}>
            Dùng ngay
          </Button>
          <Button variant="soft" size="sm" fullWidth onClick={onClose}>
            Xem ví voucher
          </Button>
        </div>
      </div>
    </div>
  );
}
