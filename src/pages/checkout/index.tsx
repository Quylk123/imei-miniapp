import { ArrowRight2, Location, TicketDiscount } from "iconsax-react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import CheckoutVoucherSheet from "@/components/vouchers/checkout-voucher-sheet";
import { releaseMyOrderVoucher } from "@/data/supabase";
import { formatVND } from "@/lib/format";
import { evaluateVoucherForCart, selectBestVoucher } from "@/lib/voucher";
import { listenPaymentEvents, pollOrderPaid, startPhysicalPayment } from "@/services/payment";
import {
  authPendingAtom,
  cartAtom,
  cartSubtotalAtom,
  clearCartAtom,
  customerAtom,
  customerDataLoadingAtom,
  myVouchersAtom,
  paymentSuccessNoticeAtom,
  refreshMyVouchersAtom,
  shippingDraftAtom,
} from "@/state/atoms";
import type { ShippingAddress, WalletVoucher } from "@/types";

const SHIPPING_FEE = 30000;

function isAddressComplete(s: ShippingAddress): boolean {
  return !!(
    s.full_name.trim() &&
    s.phone_number.trim() &&
    s.address.trim() &&
    s.ward.trim() &&
    s.province.trim() &&
    s.commune_id?.trim() &&
    s.province_id?.trim()
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const customer = useAtomValue(customerAtom);
  const authPending = useAtomValue(authPendingAtom);
  const cart = useAtomValue(cartAtom);
  const subtotal = useAtomValue(cartSubtotalAtom);
  const vouchers = useAtomValue(myVouchersAtom);
  const customerDataLoading = useAtomValue(customerDataLoadingAtom);
  const refreshMyVouchers = useSetAtom(refreshMyVouchersAtom);
  const [shipping] = useAtom(shippingDraftAtom);
  const clearCart = useSetAtom(clearCartAtom);
  const setPaymentSuccess = useSetAtom(paymentSuccessNoticeAtom);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voucherMode, setVoucherMode] = useState<"auto" | "manual" | "none">("auto");
  const [manualVoucherId, setManualVoucherId] = useState<string | null>(null);
  const [voucherSheetOpen, setVoucherSheetOpen] = useState(false);
  const [recentClaimed, setRecentClaimed] = useState<WalletVoucher | null>(null);
  const pendingOrderRef = useRef<number | null>(null);
  const stopPollRef = useRef<(() => void) | null>(null);

  const effectiveVouchers = useMemo(() => {
    if (!recentClaimed) return vouchers;
    if (vouchers.some((v) => v.voucher_id === recentClaimed.voucher_id)) {
      return vouchers;
    }
    return [recentClaimed, ...vouchers];
  }, [vouchers, recentClaimed]);

  useEffect(() => {
    if (
      !customerDataLoading &&
      recentClaimed &&
      vouchers.some((v) => v.voucher_id === recentClaimed.voucher_id)
    ) {
      setRecentClaimed(null);
    }
  }, [customerDataLoading, recentClaimed, vouchers]);

  const bestSelection = useMemo(
    () => selectBestVoucher(effectiveVouchers, cart),
    [effectiveVouchers, cart],
  );

  const eligibleCount = useMemo(
    () =>
      effectiveVouchers.filter((v) => evaluateVoucherForCart(v, cart).eligible).length,
    [effectiveVouchers, cart],
  );

  const manualEvaluation = useMemo(() => {
    if (voucherMode !== "manual" || !manualVoucherId) return null;
    const candidate = effectiveVouchers.find((v) => v.voucher_id === manualVoucherId);
    if (!candidate) return null;
    const evaluation = evaluateVoucherForCart(candidate, cart);
    if (!evaluation.eligible || evaluation.discountAmount <= 0) return null;
    return { voucher: candidate, discountAmount: evaluation.discountAmount };
  }, [voucherMode, manualVoucherId, effectiveVouchers, cart]);

  useEffect(() => {
    if (voucherMode === "manual" && !manualEvaluation) {
      setVoucherMode("auto");
      setManualVoucherId(null);
    }
  }, [voucherMode, manualEvaluation]);

  const resolvedSelection =
    voucherMode === "none"
      ? null
      : voucherMode === "manual"
        ? manualEvaluation ?? bestSelection
        : bestSelection;

  const resolvedMode: "auto" | "manual" | "none" =
    voucherMode === "none"
      ? "none"
      : voucherMode === "manual" && manualEvaluation
        ? "manual"
        : "auto";

  const activeVoucher = resolvedSelection?.voucher ?? null;
  const discount = resolvedSelection?.discountAmount ?? 0;
  const total = Math.max(0, subtotal - discount) + SHIPPING_FEE;
  const addressOk = isAddressComplete(shipping);

  const releaseOrderVoucher = useCallback(
    (orderId: number | null) => {
      if (orderId == null) return;
      void releaseMyOrderVoucher(orderId)
        .catch(() => false)
        .finally(() => void refreshMyVouchers());
    },
    [refreshMyVouchers],
  );

  useEffect(() => {
    if (!customer) return;
    void refreshMyVouchers();
  }, [customer?.id, refreshMyVouchers]);

  useEffect(() => {
    if (authPending) return;
    if (!customer || cart.length === 0) {
      navigate("/cart", { replace: true });
    }
  }, [authPending, customer, cart.length, navigate]);

  useEffect(() => {
    if (customer && cart.length > 0 && !addressOk) {
      navigate("/shipping-address", { replace: true });
    }
  }, [customer, cart.length, addressOk, navigate]);

  useEffect(() => {
    if (!customer) return;
    const finishSuccess = (orderId: number) => {
      stopPollRef.current?.();
      stopPollRef.current = null;
      pendingOrderRef.current = null;
      clearCart();
      setPaymentSuccess({ orderId, kind: "physical" });
      navigate("/", { replace: true });
    };

    const unlisten = listenPaymentEvents((result) => {
      const orderId = pendingOrderRef.current;
      if (!orderId) return;

      switch (result.resultCode) {
        case 1:
          void refreshMyVouchers();
          finishSuccess(orderId);
          break;
        case 0:
          setError("Giao dịch đang xử lý. Hệ thống sẽ cập nhật khi có kết quả.");
          setSubmitting(false);
          stopPollRef.current?.();
          stopPollRef.current = pollOrderPaid({ orderId }, () => {
            void refreshMyVouchers();
            finishSuccess(orderId);
          });
          break;
        case -1: {
          const failedOrderId = pendingOrderRef.current;
          pendingOrderRef.current = null;
          releaseOrderVoucher(failedOrderId);
          setError(result.message ?? "Thanh toán thất bại. Vui lòng thử lại.");
          setSubmitting(false);
          break;
        }
        case -2: {
          const failedOrderId = pendingOrderRef.current;
          pendingOrderRef.current = null;
          releaseOrderVoucher(failedOrderId);
          setError("Bạn đã hủy thanh toán.");
          setSubmitting(false);
          break;
        }
        default: {
          const failedOrderId = pendingOrderRef.current;
          pendingOrderRef.current = null;
          releaseOrderVoucher(failedOrderId);
          setError(result.message ?? "Đã xảy ra lỗi, vui lòng thử lại.");
          setSubmitting(false);
        }
      }
    });

    return () => {
      unlisten();
      stopPollRef.current?.();
      stopPollRef.current = null;
    };
  }, [customer, clearCart, navigate, setPaymentSuccess, refreshMyVouchers, releaseOrderVoucher]);

  if (!customer || cart.length === 0) return null;

  const handleSelectVoucher = (voucherId: string | null) => {
    if (voucherId === null) {
      setVoucherMode("none");
      setManualVoucherId(null);
    } else {
      setVoucherMode("manual");
      setManualVoucherId(voucherId);
    }
  };

  const onPlaceOrder = async () => {
    if (submitting) return;
    if (!addressOk) {
      navigate("/shipping-address");
      return;
    }
    stopPollRef.current?.();
    stopPollRef.current = null;
    pendingOrderRef.current = null;
    setVoucherSheetOpen(false);
    setSubmitting(true);
    setError(null);
    try {
      const { order_id } = await startPhysicalPayment({
        customer_id: customer.id,
        items: cart.map((it) => ({ product_id: it.product_id, quantity: it.quantity })),
        shipping_address: shipping,
        shipping_fee: SHIPPING_FEE,
        voucher_id: activeVoucher?.voucher_id ?? null,
        onOrderCreated: (id) => {
          pendingOrderRef.current = id;
        },
      });

      pendingOrderRef.current = order_id;
    } catch (err: any) {
      console.error("[checkout] startPhysicalPayment failed:", err);
      const failedOrderId = pendingOrderRef.current;
      pendingOrderRef.current = null;
      if (failedOrderId != null) {
        releaseOrderVoucher(failedOrderId);
      } else {
        void refreshMyVouchers();
      }
      setError(err?.message ?? "Tạo đơn thất bại. Vui lòng thử lại.");
      setSubmitting(false);
    }
  };

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-[calc(112px+env(safe-area-inset-bottom))]">
        {/* Địa chỉ nhận hàng */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Địa chỉ nhận hàng</h2>

          {addressOk ? (
            <button
              type="button"
              onClick={() => navigate("/shipping-address")}
              className="w-full text-left flex items-center gap-3"
            >
              <span className="w-10 h-10 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                <Location size={20} variant="Linear" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-ink truncate">
                  {shipping.full_name}
                </div>
                <div className="text-[12px] text-muted mt-0.5 tabular-nums">
                  {shipping.phone_number}
                </div>
              </div>
              <ArrowRight2 size={16} variant="Linear" className="text-muted shrink-0" />
            </button>
          ) : (
            <div className="rounded-[12px] bg-warning-bg px-3.5 py-2.5 text-[13px] text-warning-text">
              Chưa có địa chỉ giao hàng. Vui lòng bổ sung để tiếp tục đặt hàng.
            </div>
          )}

          {addressOk && (
            <div className="mt-2.5 text-[13px] leading-[1.45] text-body">
              {shipping.full_address ||
                [shipping.address, shipping.ward, shipping.district, shipping.province]
                  .filter(Boolean)
                  .join(", ")}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate("/shipping-address")}
            className="mt-2.5 text-[13px] font-semibold text-brand active:opacity-75"
          >
            {addressOk ? "Sửa địa chỉ" : "+ Thêm địa chỉ giao hàng"}
          </button>
        </section>

        {/* Sản phẩm */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-2">
            Sản phẩm ({cart.length})
          </h2>
          <ul className="divide-y divide-hairline-soft">
            {cart.map((it) => (
              <li key={it.product_id} className="py-3 first:pt-1 last:pb-0 flex items-center gap-3">
                <img
                  src={it.thumbnail}
                  className="w-14 h-14 rounded-[12px] object-cover bg-surface-subtle shrink-0"
                  alt={it.name}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] leading-[1.3] font-bold text-ink line-clamp-2">
                    {it.name}
                  </div>
                  <div className="text-[12px] text-muted mt-0.5">
                    SL: {it.quantity}
                  </div>
                </div>
                <div className="text-[14px] font-bold text-brand tabular-nums shrink-0">
                  {formatVND(it.unit_price * it.quantity)}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Voucher ưu đãi */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[15px] font-bold text-ink">Voucher ưu đãi</h2>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setVoucherSheetOpen(true)}
              className="text-[13px] font-semibold text-brand active:opacity-75 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {activeVoucher ? "Đổi" : "Chọn"}
            </button>
          </div>

          {activeVoucher ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => setVoucherSheetOpen(true)}
              className="w-full text-left rounded-[12px] bg-surface-soft border border-hairline-soft px-3 py-2.5 flex items-center justify-between gap-3 active:bg-surface-subtle transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <TicketDiscount size={18} variant="Linear" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-[7px] bg-surface border border-hairline-soft font-mono text-[11px] font-bold text-ink">
                      {activeVoucher.code}
                    </span>
                    {resolvedMode === "auto" && (
                      <span className="px-2 py-0.5 rounded-full bg-success-bg text-success-text text-[11px] font-semibold">
                        Tự động áp
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-muted mt-0.5 truncate">
                    {activeVoucher.name}
                  </div>
                </div>
              </div>
              <span className="text-[14px] font-bold text-success-text tabular-nums shrink-0">
                -{formatVND(discount)}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => setVoucherSheetOpen(true)}
              className="w-full text-left rounded-[12px] bg-surface-soft border border-hairline-soft px-3 py-2.5 flex items-center justify-between gap-3 active:bg-surface-subtle transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-[10px] bg-surface-subtle text-muted flex items-center justify-center shrink-0">
                  <TicketDiscount size={18} variant="Linear" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-ink">
                    Chọn hoặc nhập mã voucher
                  </div>
                  {eligibleCount > 0 && (
                    <div className="text-[12px] font-medium text-brand mt-0.5">
                      {eligibleCount} mã khả dụng
                    </div>
                  )}
                </div>
              </div>
              <ArrowRight2 size={16} variant="Linear" className="text-muted shrink-0" />
            </button>
          )}
        </section>

        {/* Tóm tắt */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Tóm tắt</h2>
          <div className="space-y-2 text-[14px] leading-[1.4]">
            <Row label="Tạm tính" value={formatVND(subtotal)} />
            {discount > 0 && activeVoucher && (
              <Row
                label={`Giảm giá voucher (${activeVoucher.code})`}
                value={`-${formatVND(discount)}`}
                valueClassName="text-success-text"
              />
            )}
            <Row label="Phí vận chuyển" value={formatVND(SHIPPING_FEE)} />
          </div>
          <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[15px] font-bold text-ink">Tổng cộng</span>
            <span className="text-[18px] font-bold text-ink tabular-nums">
              {formatVND(total)}
            </span>
          </div>
        </section>

        {error && (
          <div className="px-4 py-3 rounded-[14px] bg-danger-bg text-danger-text text-[13px] leading-[1.45]">
            {error}
          </div>
        )}
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="text-[12px] text-muted">Tổng cộng</div>
            <div className="text-[20px] leading-[1.2] font-bold text-ink tabular-nums truncate">
              {formatVND(total)}
            </div>
          </div>
          <Button
            onClick={onPlaceOrder}
            className="flex-[1.3]"
            disabled={submitting || !addressOk}
          >
            {submitting ? (
              <span className="flex items-center gap-sm justify-center">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Đang xử lý...
              </span>
            ) : (
              "Đặt hàng"
            )}
          </Button>
        </div>
      </div>

      <CheckoutVoucherSheet
        open={voucherSheetOpen && !submitting}
        onClose={() => setVoucherSheetOpen(false)}
        vouchers={effectiveVouchers}
        cart={cart}
        selectedVoucherId={activeVoucher?.voucher_id ?? null}
        onSelectVoucher={handleSelectVoucher}
        onVoucherClaimed={(voucher) => setRecentClaimed(voucher)}
      />
    </Page>
  );
}

function Row({
  label,
  value,
  valueClassName = "text-ink",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span className={`font-semibold tabular-nums shrink-0 ${valueClassName}`}>
        {value}
      </span>
    </div>
  );
}
