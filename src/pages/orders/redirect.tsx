import { Clock, CloseCircle, InfoCircle } from "iconsax-react";
import { useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Payment } from "zmp-sdk/apis";

import Button from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { pollOrderPaid } from "@/services/payment";
import {
  clearCartAtom,
  paymentSuccessNoticeAtom,
  refreshMyVouchersAtom,
} from "@/state/atoms";

type Phase = "checking" | "pending" | "fail";

export default function OrderRedirectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setPaymentSuccess = useSetAtom(paymentSuccessNoticeAtom);
  const clearCart = useSetAtom(clearCartAtom);
  const refreshMyVouchers = useSetAtom(refreshMyVouchersAtom);
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stopPolling: (() => void) | undefined;

    const completeAndGoHome = (
      order?: { id: number; kind?: "imei" | "physical"; payment_status?: string } | null,
    ) => {
      if (cancelled) return;
      if (order?.kind === "physical") {
        clearCart();
      }
      void refreshMyVouchers();
      setPaymentSuccess({
        orderId: order?.id ?? null,
        kind: order?.kind,
      });
      navigate("/", { replace: true });
    };

    (async () => {
      try {
        const result: any = await new Promise((resolve, reject) => {
          Payment.checkTransaction({
            data: location.search || window.location.search || window.location.href,
            success: resolve,
            fail: reject,
          });
        });

        if (cancelled) return;

        const zmpOrderId = result?.orderId as string | undefined;
        const code = result?.resultCode as number | undefined;

        if (code === 1 && zmpOrderId) {
          const { data: order } = await supabase
            .from("orders")
            .select("id, kind, payment_status")
            .eq("zmp_order_id", zmpOrderId)
            .maybeSingle();
          completeAndGoHome(order);
          return;
        }

        if (code === 0) {
          setPhase("pending");
          setMessage(
            result?.msg ??
              "Hệ thống sẽ cập nhật trạng thái trong Đơn hàng sau khi có kết quả xác nhận.",
          );
          if (zmpOrderId) {
            stopPolling = pollOrderPaid({ zmpOrderId }, (order) => {
              completeAndGoHome(order);
            });
          }
          return;
        }

        setPhase("fail");
        setMessage(
          result?.msg ??
            "Không xác thực được giao dịch. Bạn có thể quay lại và thử thanh toán sau.",
        );
      } catch (err: any) {
        if (cancelled) return;
        setPhase("fail");
        setMessage(
          err?.message ??
            "Không xác thực được giao dịch. Bạn có thể quay lại và thử thanh toán sau.",
        );
      }
    })();

    return () => {
      cancelled = true;
      stopPolling?.();
    };
  }, [navigate, location.search, setPaymentSuccess, clearCart, refreshMyVouchers]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-base text-center">
        {phase === "checking" && (
          <div className="w-full max-w-[340px] space-y-4">
            <div className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center mx-auto">
              <Clock size={30} variant="Linear" />
            </div>
            <h1 className="text-[24px] leading-[1.25] font-bold text-ink">
              Đang xác thực giao dịch...
            </h1>
            <p className="text-[13px] leading-[1.5] text-muted">
              Vui lòng không đóng ứng dụng trong khi hệ thống xác nhận thanh toán.
            </p>
            <div className="rounded-[14px] bg-info-bg p-3.5 flex items-center gap-2.5 text-[13px] text-info-text text-left">
              <InfoCircle size={18} variant="Linear" className="shrink-0" />
              <span>Hệ thống đang kiểm tra kết quả thanh toán.</span>
            </div>
          </div>
        )}

        {phase === "pending" && (
          <div className="w-full max-w-[340px] space-y-4">
            <div className="w-16 h-16 rounded-full bg-warning-bg text-accent flex items-center justify-center mx-auto">
              <Clock size={30} variant="Linear" />
            </div>
            <h1 className="text-[24px] leading-[1.25] font-bold text-ink">
              Giao dịch đang xử lý
            </h1>
            <p className="text-[13px] leading-[1.5] text-muted">{message}</p>
          </div>
        )}

        {phase === "fail" && (
          <div className="w-full max-w-[340px] space-y-4">
            <div className="w-16 h-16 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
              <CloseCircle size={30} variant="Linear" />
            </div>
            <h1 className="text-[24px] leading-[1.25] font-bold text-ink">
              Thanh toán thất bại
            </h1>
            <p className="text-[13px] leading-[1.5] text-muted">{message}</p>
          </div>
        )}
      </div>

      {phase !== "checking" && (
        <div className="bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
          {phase === "pending" ? (
            <Button fullWidth onClick={() => navigate("/orders", { replace: true })}>
              Xem danh sách đơn hàng
            </Button>
          ) : (
            <Button fullWidth onClick={() => navigate("/", { replace: true })}>
              Về trang chủ
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
