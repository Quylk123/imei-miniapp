import {
  ArrowRight2,
  Bag2,
  Box1,
  Clock,
  Headphone,
  InfoCircle,
  Location,
  Receipt2,
  ShieldTick,
  Simcard1,
  TickCircle,
  TruckFast,
  type IconProps,
} from "iconsax-react";
import type { ComponentType, ReactNode } from "react";
import { useAtomValue } from "jotai";
import { useParams } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { usePageHeader } from "@/hooks/use-page-header";
import { formatDateTime, formatVND } from "@/lib/format";
import { openSupportChat } from "@/lib/support";
import { myOrdersAtom, packagesAtom } from "@/state/atoms";
import type { OrderStatus } from "@/types";

const PAYMENT_LABEL: Record<string, string> = {
  zalopay: "Zalo Pay",
  momo: "MoMo",
  vnpay: "VNPay",
  cod: "Thanh toán khi nhận hàng",
  bank_transfer: "Chuyển khoản ngân hàng",
  checkout_sdk: "Zalo Checkout",
};

const statusLabel: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  packing: "Đang đóng gói",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
  returned: "Đã trả",
  paid: "Đã thanh toán",
  activated: "Đã kích hoạt",
  failed: "Thất bại",
  refunded: "Đã hoàn tiền",
};

const statusBadgeStyle: Record<OrderStatus, string> = {
  pending: "bg-warning-bg text-warning-text",
  confirmed: "bg-info-bg text-brand",
  packing: "bg-warning-bg text-warning-text",
  shipping: "bg-info-bg text-brand",
  delivered: "bg-success-bg text-success-text",
  cancelled: "bg-danger-bg text-danger-text",
  returned: "bg-surface-subtle text-muted",
  paid: "bg-info-bg text-brand",
  activated: "bg-success-bg text-success-text",
  failed: "bg-danger-bg text-danger-text",
  refunded: "bg-surface-subtle text-muted",
};

interface StepDef {
  status: OrderStatus;
  label: string;
  desc: string;
  Icon: ComponentType<IconProps>;
}

const imeiSteps: StepDef[] = [
  {
    status: "pending",
    label: "Chờ kích hoạt",
    desc: "Đang chờ xác nhận thanh toán",
    Icon: Clock,
  },
  {
    status: "activated",
    label: "Đã kích hoạt",
    desc: "Gói cước đã được kích hoạt vào SIM",
    Icon: Simcard1,
  },
];

const physicalSteps: StepDef[] = [
  {
    status: "pending",
    label: "Chờ xác nhận",
    desc: "Đơn hàng đã được tiếp nhận",
    Icon: Receipt2,
  },
  {
    status: "confirmed",
    label: "Đã xác nhận",
    desc: "Shop đã xác nhận đơn hàng",
    Icon: ShieldTick,
  },
  {
    status: "packing",
    label: "Đang đóng gói",
    desc: "Đang chuẩn bị và đóng gói sản phẩm",
    Icon: Box1,
  },
  {
    status: "shipping",
    label: "Đang giao",
    desc: "Đơn hàng đang trên đường giao tới bạn",
    Icon: TruckFast,
  },
  {
    status: "delivered",
    label: "Đã giao",
    desc: "Giao hàng thành công",
    Icon: TickCircle,
  },
];

const TERMINAL_STOP_STATUSES = new Set<OrderStatus>([
  "cancelled",
  "returned",
  "failed",
  "refunded",
]);

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const orders = useAtomValue(myOrdersAtom);
  const allPackages = useAtomValue(packagesAtom);
  const numericOrderId = Number(orderId);
  const order = Number.isFinite(numericOrderId)
    ? orders.find((o) => o.id === numericOrderId)
    : undefined;

  usePageHeader({ title: order ? `Đơn #${order.id}` : undefined });

  if (!order) {
    return (
      <Page noBottomNavSpace>
        <div className="py-xxl text-center text-[14px] text-muted">
          Không tìm thấy đơn hàng.
        </div>
      </Page>
    );
  }

  const steps = order.kind === "physical" ? physicalSteps : imeiSteps;
  const isTerminalStop = TERMINAL_STOP_STATUSES.has(order.status);
  const isFinalDone =
    (order.kind === "physical" && order.status === "delivered") ||
    (order.kind === "imei" && order.status === "activated");
  const currentIdx = isTerminalStop
    ? -1
    : Math.max(0, steps.findIndex((s) => s.status === order.status));

  const rawShipping = order.shipping as (Record<string, string | undefined> & typeof order.shipping) | undefined;
  const recipientName = rawShipping?.full_name || rawShipping?.recipient_name || "";
  const recipientPhone = rawShipping?.phone_number || rawShipping?.recipient_phone || "";
  const formattedAddress =
    rawShipping?.full_address ||
    [
      rawShipping?.address || rawShipping?.street,
      rawShipping?.ward,
      rawShipping?.district,
      rawShipping?.province,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-6">
        {/* Trạng thái đơn hàng */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-ink">Trạng thái đơn hàng</h2>
            <span
              className={`inline-flex px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusBadgeStyle[order.status]}`}
            >
              {statusLabel[order.status]}
            </span>
          </div>

          {isTerminalStop ? (
            <div className="mt-3.5 rounded-[14px] bg-surface-soft border border-hairline-soft p-3.5 flex items-start gap-3">
              <span
                className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${statusBadgeStyle[order.status]}`}
              >
                <InfoCircle size={18} variant="Bold" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-ink">
                  {statusLabel[order.status]}
                </div>
                <div className="text-[12px] text-muted mt-0.5 leading-[1.45]">
                  {order.status === "cancelled"
                    ? "Đơn hàng đã được hủy."
                    : order.status === "returned"
                      ? "Đơn hàng đã được hoàn trả."
                      : order.status === "refunded"
                        ? "Giao dịch đã được hoàn tiền."
                        : "Thanh toán hoặc xử lý đơn hàng không thành công."}
                </div>
              </div>
            </div>
          ) : (
            <ol className="mt-4">
              {steps.map((step, i) => {
                const isLast = i === steps.length - 1;
                const isCompleted = i < currentIdx || (isFinalDone && i === currentIdx);
                const isCurrent = !isFinalDone && i === currentIdx;
                const StepIcon = step.Icon;

                return (
                  <li key={step.status} className="flex items-stretch gap-3">
                    {/* Cột icon + đường nối dọc căn giữa */}
                    <div className="w-9 flex flex-col items-center shrink-0">
                      <span
                        className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 transition-all ${
                          isCurrent
                            ? "bg-brand text-white shadow-[0_4px_12px_rgba(7,84,191,0.28)] ring-4 ring-brand-soft"
                            : isCompleted
                              ? "bg-success-bg text-success-text border border-success-text/15"
                              : "bg-surface-soft text-muted-soft border border-hairline-soft"
                        }`}
                      >
                        <StepIcon
                          size={18}
                          variant={isCurrent || isCompleted ? "Bold" : "Linear"}
                        />
                      </span>
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`w-[2px] flex-1 min-h-[16px] my-1 rounded-full ${
                            isCompleted ? "bg-success-text/30" : "bg-hairline-soft"
                          }`}
                        />
                      )}
                    </div>

                    {/* Nội dung bước */}
                    <div className={`flex-1 min-w-0 ${isLast ? "pt-1.5" : "pt-1.5 pb-4"}`}>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[14px] leading-[1.3] ${
                            isCurrent
                              ? "font-bold text-brand"
                              : isCompleted
                                ? "font-semibold text-ink"
                                : "font-medium text-muted"
                          }`}
                        >
                          {step.label}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand text-[10px] font-bold">
                            Hiện tại
                          </span>
                        )}
                      </div>
                      {(isCurrent || isCompleted) && (
                        <div className="text-[12px] leading-[1.4] text-muted mt-0.5">
                          {step.desc}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Sản phẩm / Gói cước */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-2.5">
            {order.kind === "imei" ? "Gói cước" : "Sản phẩm"}
          </h2>
          <ul className="divide-y divide-hairline-soft">
            {order.items.map((it) => {
              const pkg = it.package_id
                ? allPackages.find((p) => p.id === it.package_id)
                : undefined;
              return (
                <li
                  key={it.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                >
                  {it.thumbnail ? (
                    <img
                      src={it.thumbnail}
                      alt=""
                      className="w-12 h-12 rounded-[10px] object-cover bg-surface-subtle shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                      {order.kind === "imei" ? (
                        <Simcard1 size={20} variant="Linear" />
                      ) : (
                        <Bag2 size={20} variant="Linear" />
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] leading-[1.35] font-bold text-ink line-clamp-2">
                      {it.name}
                    </div>
                    {order.kind === "imei" ? (
                      pkg?.description && (
                        <div className="text-[12px] text-muted mt-0.5 line-clamp-1">
                          {pkg.description}
                        </div>
                      )
                    ) : (
                      <div className="text-[12px] text-muted mt-0.5">
                        SL: {it.quantity}
                      </div>
                    )}
                  </div>
                  <div className="text-[14px] font-bold text-brand tabular-nums shrink-0">
                    {formatVND(it.subtotal)}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Địa chỉ nhận hàng (chỉ đơn vật lý) */}
        {order.kind === "physical" && rawShipping && (
          <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2">
            <h2 className="text-[15px] font-bold text-ink">Địa chỉ nhận hàng</h2>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                <Location size={18} variant="Linear" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-ink truncate">
                  {recipientName || "Người nhận"}
                </div>
                {recipientPhone && (
                  <div className="text-[12px] text-muted tabular-nums">
                    {recipientPhone}
                  </div>
                )}
              </div>
              <ArrowRight2 size={14} variant="Linear" className="text-muted shrink-0" />
            </div>
            {formattedAddress && (
              <div className="text-[13px] leading-[1.45] text-body">
                {formattedAddress}
              </div>
            )}
          </section>
        )}

        {/* Thanh toán */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-2.5">Thanh toán</h2>
          <div className="space-y-2 text-[14px]">
            <Row
              label="Phương thức"
              value={
                order.payment_method && PAYMENT_LABEL[order.payment_method]
                  ? PAYMENT_LABEL[order.payment_method]
                  : "Chưa xác định"
              }
            />
            <Row label="Ngày đặt" value={formatDateTime(order.created_at) ?? ""} />
            {order.paid_at && (
              <Row
                label="Thời gian thanh toán"
                value={formatDateTime(order.paid_at) ?? ""}
              />
            )}
            <Row label="Tạm tính" value={formatVND(order.subtotal)} />
            {order.shipping_fee > 0 && (
              <Row label="Phí vận chuyển" value={formatVND(order.shipping_fee)} />
            )}
            {order.discount > 0 && (
              <Row
                label={
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <span>Giảm giá</span>
                    {order.voucher_code && (
                      <span className="px-2 py-0.5 rounded-[8px] bg-brand-soft text-brand font-mono text-[11px] font-bold">
                        {order.voucher_code}
                      </span>
                    )}
                  </span>
                }
                value={`-${formatVND(order.discount)}`}
                valueClassName="text-success-text"
              />
            )}
          </div>
          <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[15px] font-bold text-ink">Tổng cộng</span>
            <span className="text-[18px] font-bold text-ink tabular-nums">
              {formatVND(order.total)}
            </span>
          </div>
        </section>

        <Button
          variant="soft"
          fullWidth
          onClick={openSupportChat}
          leftIcon={<Headphone size={18} variant="Linear" />}
        >
          Liên hệ hỗ trợ
        </Button>
      </div>
    </Page>
  );
}

function Row({
  label,
  value,
  valueClassName = "text-ink",
}: {
  label: ReactNode;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted min-w-0">{label}</span>
      <span className={`font-semibold text-right tabular-nums shrink-0 ${valueClassName}`}>
        {value}
      </span>
    </div>
  );
}
