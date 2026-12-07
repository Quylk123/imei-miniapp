import { ArrowRight2, Bag2, Simcard1 } from "iconsax-react";
import { useAtomValue } from "jotai";
import { useNavigate } from "react-router-dom";

import { displayImei, formatExpiry, formatVND } from "@/lib/format";
import { myImeisAtom } from "@/state/atoms";
import type { Order, OrderStatus } from "@/types";

interface Props {
  order: Order;
}

const statusMeta: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  // physical
  pending: { label: "Chờ xác nhận", badgeClass: "bg-warning-bg text-warning-text" },
  confirmed: { label: "Đã xác nhận", badgeClass: "bg-info-bg text-brand" },
  packing: { label: "Đang đóng gói", badgeClass: "bg-warning-bg text-warning-text" },
  shipping: { label: "Đang giao", badgeClass: "bg-info-bg text-brand" },
  delivered: { label: "Đã giao", badgeClass: "bg-success-bg text-success-text" },
  cancelled: { label: "Đã hủy", badgeClass: "bg-danger-bg text-danger-text" },
  returned: { label: "Đã trả", badgeClass: "bg-surface-subtle text-muted" },
  // imei
  paid: { label: "Đã thanh toán", badgeClass: "bg-info-bg text-brand" },
  activated: { label: "Đã kích hoạt", badgeClass: "bg-success-bg text-success-text" },
  failed: { label: "Thất bại", badgeClass: "bg-danger-bg text-danger-text" },
  refunded: { label: "Đã hoàn tiền", badgeClass: "bg-surface-subtle text-muted" },
};

export default function OrderRow({ order }: Props) {
  const navigate = useNavigate();
  const myImeis = useAtomValue(myImeisAtom);
  const meta = statusMeta[order.status];
  const first = order.items[0];
  const isImei = order.kind === "imei";

  // Tra số IMEI thật theo imei_id (tránh cắt nhầm UUID), fallback đọc từ chuỗi tên nếu có
  const matchedImei = first?.imei_id
    ? myImeis.find((im) => im.id === first.imei_id)
    : undefined;
  const fallbackDigits = first?.name?.match(/\d{10,}/)?.[0];
  const rawImei = matchedImei?.imei_number ?? fallbackDigits;
  const imeiDigits = rawImei ? displayImei(rawImei).slice(-4) : null;

  const cleanPackageTitle = isImei && first?.name
    ? first.name.replace(/\s*\([^)]*\)\s*$/, "").trim()
    : first?.name ?? "Gói cước SIM";

  return (
    <button
      type="button"
      onClick={() => navigate(`/orders/${order.id}`)}
      className="w-full text-left bg-surface rounded-[18px] border border-hairline p-4 shadow-card active:bg-surface-soft active:scale-[0.985] transition-all duration-150"
    >
      {/* Header thẻ: Mã đơn + Badge trạng thái */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[16px] leading-[1.3] font-bold text-ink">
          Đơn #{order.id}
        </span>
        <span
          className={`px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
        >
          {meta.label}
        </span>
      </div>

      {/* Thân thẻ: Ảnh / Icon + Tên sản phẩm hoặc gói cước */}
      {isImei ? (
        <div className="mt-3 flex items-center gap-3">
          <span className="w-11 h-11 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <Simcard1 size={22} variant="Linear" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] leading-[1.35] font-semibold text-ink line-clamp-1">
              {cleanPackageTitle}
            </div>
            <div className="mt-0.5 text-[12px] text-muted font-mono">
              {imeiDigits ? `IMEI · •••• ${imeiDigits}` : "Thanh toán gói cước"}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3">
          {first?.thumbnail ? (
            <img
              src={first.thumbnail}
              alt={first.name}
              className="w-12 h-12 rounded-[12px] object-cover bg-surface-subtle border border-hairline-soft shrink-0"
            />
          ) : (
            <span className="w-12 h-12 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Bag2 size={22} variant="Linear" />
            </span>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-[14px] leading-[1.35] font-semibold text-ink line-clamp-2">
              {first?.name ?? "Đơn hàng"}
            </div>
            <div className="mt-0.5 text-[12px] text-muted">
              {first?.quantity ? `Số lượng: x${first.quantity}` : "Đơn sản phẩm"}
              {order.items.length > 1 ? ` · +${order.items.length - 1} sản phẩm khác` : ""}
            </div>
          </div>
        </div>
      )}

      {/* Chân thẻ: Ngày đặt + Tổng tiền */}
      <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between gap-2">
        <span className="text-[13px] text-muted tabular-nums">
          {formatExpiry(order.created_at)}
        </span>
        <span className="inline-flex items-center gap-1 text-[16px] font-bold text-brand tabular-nums">
          {formatVND(order.total)}
          <ArrowRight2 size={15} variant="Linear" className="text-muted shrink-0" />
        </span>
      </div>
    </button>
  );
}
