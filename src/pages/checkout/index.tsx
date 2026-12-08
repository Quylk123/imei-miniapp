import { ArrowRight2, Location } from "iconsax-react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { formatVND } from "@/lib/format";
import { listenPaymentEvents, pollOrderPaid, startPhysicalPayment } from "@/services/payment";
import {
  authPendingAtom,
  cartAtom,
  cartSubtotalAtom,
  clearCartAtom,
  customerAtom,
  paymentSuccessNoticeAtom,
  shippingDraftAtom,
} from "@/state/atoms";
import type { ShippingAddress } from "@/types";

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
  const [shipping] = useAtom(shippingDraftAtom);
  const clearCart = useSetAtom(clearCartAtom);
  const setPaymentSuccess = useSetAtom(paymentSuccessNoticeAtom);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingOrderRef = useRef<number | null>(null);
  const stopPollRef = useRef<(() => void) | null>(null);

  const total = subtotal + SHIPPING_FEE;
  const addressOk = isAddressComplete(shipping);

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
          finishSuccess(orderId);
          break;
        case 0:
          setError("Giao dịch đang xử lý. Hệ thống sẽ cập nhật khi có kết quả.");
          setSubmitting(false);
          stopPollRef.current?.();
          stopPollRef.current = pollOrderPaid({ orderId }, () => {
            finishSuccess(orderId);
          });
          break;
        case -1:
          pendingOrderRef.current = null;
          setError(result.message ?? "Thanh toán thất bại. Vui lòng thử lại.");
          setSubmitting(false);
          break;
        case -2:
          pendingOrderRef.current = null;
          setError("Bạn đã hủy thanh toán.");
          setSubmitting(false);
          break;
        default:
          pendingOrderRef.current = null;
          setError(result.message ?? "Đã xảy ra lỗi, vui lòng thử lại.");
          setSubmitting(false);
      }
    });

    return () => {
      unlisten();
      stopPollRef.current?.();
      stopPollRef.current = null;
    };
  }, [customer, clearCart, navigate, setPaymentSuccess]);

  if (!customer || cart.length === 0) return null;

  const onPlaceOrder = async () => {
    if (!addressOk) {
      navigate("/shipping-address");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { order_id } = await startPhysicalPayment({
        customer_id: customer.id,
        items: cart.map((it) => ({ product_id: it.product_id, quantity: it.quantity })),
        shipping_address: shipping,
        shipping_fee: SHIPPING_FEE,
        onOrderCreated: (id) => {
          pendingOrderRef.current = id;
        },
      });

      pendingOrderRef.current = order_id;
    } catch (err: any) {
      console.error("[checkout] startPhysicalPayment failed:", err);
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

        {/* Tóm tắt */}
        <section className="bg-surface rounded-[16px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Tóm tắt</h2>
          <div className="space-y-2 text-[14px] leading-[1.4]">
            <Row label="Tạm tính" value={formatVND(subtotal)} />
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
    </Page>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-ink tabular-nums">{value}</span>
    </div>
  );
}
