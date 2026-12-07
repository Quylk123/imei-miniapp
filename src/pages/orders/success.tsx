import { TickCircle } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Button from "@/components/ui/button";
import { setRenewalIntent } from "@/data/supabase";
import { formatVND } from "@/lib/format";
import { myOrdersAtom, refreshCustomerDataAtom } from "@/state/atoms";

export default function OrderSuccessPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const refresh = useSetAtom(refreshCustomerDataAtom);
  const orders = useAtomValue(myOrdersAtom);
  const didRefresh = useRef(false);

  const order = orders.find((o) => String(o.id) === orderId);
  const isImeiOrder = order ? order.kind === "imei" : true;

  const [intent, setIntent] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (didRefresh.current) return;
    didRefresh.current = true;
    refresh();
    const timer = setTimeout(() => {
      refresh();
    }, 3000);
    return () => clearTimeout(timer);
  }, [refresh]);

  const pickIntent = async (value: boolean) => {
    if (!orderId) return;
    const next = intent === value ? null : value;
    setIntent(next);
    setSaving(true);
    try {
      await setRenewalIntent(Number(orderId), next);
    } catch (err) {
      console.warn("[order-success] set renewal_intent failed:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-base py-lg text-center">
        <div className="w-16 h-16 rounded-full bg-success-bg text-success-text flex items-center justify-center">
          <TickCircle size={32} variant="Linear" />
        </div>

        <h1 className="mt-5 text-[24px] leading-[1.25] font-bold text-ink">
          {isImeiOrder ? "Kích hoạt thành công" : "Thanh toán thành công"}
        </h1>

        {isImeiOrder ? (
          <>
            <p className="mt-3 text-[16px] leading-[1.4] font-bold text-ink max-w-[320px]">
              Quý khách có muốn nhận thông báo khi gói cước sắp hết hạn không?
            </p>
            <p className="mt-2 text-[13px] leading-[1.5] text-muted max-w-[320px]">
              Viễn Thông 88 sẽ chủ động nhắc gia hạn, giúp Quý khách duy trì kết nối và
              tránh gián đoạn dịch vụ.
            </p>

            <section className="mt-6 w-full max-w-[360px] bg-surface rounded-[18px] border border-hairline-soft p-3.5 shadow-card space-y-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => pickIntent(true)}
                className={`w-full h-11 rounded-[12px] border text-[14px] font-semibold transition-colors ${
                  intent === true
                    ? "bg-brand-soft border-brand text-brand font-bold"
                    : "bg-surface border-hairline-soft text-body active:bg-surface-soft"
                }`}
              >
                Đồng ý nhận thông báo
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => pickIntent(false)}
                className={`w-full h-11 rounded-[12px] border text-[14px] font-semibold transition-colors ${
                  intent === false
                    ? "bg-brand-soft border-brand text-brand font-bold"
                    : "bg-surface border-hairline-soft text-body active:bg-surface-soft"
                }`}
              >
                Không, cảm ơn
              </button>
            </section>
          </>
        ) : (
          <>
            <p className="mt-2 text-[13px] leading-[1.5] text-muted max-w-[300px]">
              Đơn hàng #{orderId} đã được ghi nhận. Theo dõi trạng thái trong Đơn hàng.
            </p>
            {order && (
              <section className="mt-6 w-full max-w-[360px] bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-2.5">
                <div className="text-[15px] font-bold text-ink">Thông tin đơn hàng</div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Mã đơn hàng</span>
                  <span className="font-bold text-ink">#{order.id}</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Tổng thanh toán</span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatVND(order.total)}
                  </span>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <div className="bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <Button fullWidth onClick={() => navigate("/", { replace: true })}>
          Về trang chủ
        </Button>
      </div>
    </div>
  );
}
