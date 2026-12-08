import { Gift, TicketDiscount } from "iconsax-react";
import { useEffect } from "react";

import Button from "@/components/ui/button";
import {
  VoucherTicketShell,
  formatTicketValidity,
} from "@/components/vouchers/voucher-card";
import { formatVND } from "@/lib/format";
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

  const scopeText =
    voucher.description ||
    (voucher.scope === "product"
      ? `Áp dụng: ${voucher.product_name ?? "Sản phẩm chỉ định"}`
      : "Áp dụng toàn cửa hàng");
  const validity = formatTicketValidity(voucher);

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
        className="relative w-full max-w-[364px] rounded-[24px] bg-surface border border-hairline-soft p-5 text-center shadow-float"
      >
        <div
          className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full ${
            alreadyClaimed
              ? "bg-brand-soft text-brand"
              : "bg-success-bg text-success-text"
          }`}
        >
          {alreadyClaimed ? (
            <TicketDiscount size={32} variant="Bold" />
          ) : (
            <Gift size={32} variant="Bold" />
          )}
        </div>

        <h2
          id="voucher-claimed-title"
          className="text-[20px] leading-[1.3] font-bold text-ink"
        >
          {alreadyClaimed ? "Voucher đã có trong ví" : "Nhận voucher thành công!"}
        </h2>

        <p className="mt-1 text-[13px] leading-[1.5] text-muted">
          {alreadyClaimed
            ? "Mã ưu đãi này đã được lưu sẵn trong ví voucher của bạn."
            : "Ưu đãi đã được lưu vào ví voucher để bạn dùng khi đặt hàng."}
        </p>

        {/* Thẻ voucher 2 cột */}
        <div className="mt-4 text-left">
          <VoucherTicketShell voucher={voucher} compact notchBgClass="bg-surface">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[14px] leading-[1.3] font-bold text-ink line-clamp-1 flex-1 min-w-0">
                  {voucher.name}
                </div>
                <span className="px-2 py-0.5 rounded-[7px] bg-surface-subtle font-mono text-[10px] font-bold text-ink shrink-0">
                  {voucher.code}
                </span>
              </div>
              <p className="text-[12px] text-muted mt-1 line-clamp-1 leading-[1.4]">
                {scopeText}
              </p>
              <div className="text-[11px] text-muted-soft mt-0.5 tabular-nums">
                Đơn tối thiểu: {formatVND(voucher.min_order_amount)}
              </div>
            </div>

            <div className="pt-1">
              <div className="text-[10px] font-semibold tracking-wider text-muted-soft uppercase">
                {validity.heading}
              </div>
              <div className="text-[11px] font-medium text-muted tabular-nums">
                {validity.value}
              </div>
            </div>
          </VoucherTicketShell>
        </div>

        <div className="mt-5 space-y-2">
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
