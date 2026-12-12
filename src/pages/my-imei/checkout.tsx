import { InfoCircle, Simcard1 } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { fetchMyIMEIs } from "@/data/supabase";
import { displayImei, formatVND } from "@/lib/format";
import { previewExpiry, resolveTargetPackage } from "@/lib/imei-package";
import { openSupportChat } from "@/lib/support";
import { listenPaymentEvents, pollOrderPaid, startImeiPayment } from "@/services/payment";
import {
  authPendingAtom,
  catalogLoadingAtom,
  customerAtom,
  customerDataLoadingAtom,
  myImeisAtom,
  packagesAtom,
  pageHeaderOverrideAtom,
  paymentSuccessNoticeAtom,
} from "@/state/atoms";

export default function ImeiCheckoutPage() {
  const { imeiId } = useParams<{ imeiId: string }>();
  const navigate = useNavigate();
  const customer = useAtomValue(customerAtom);
  const isAuthPending = useAtomValue(authPendingAtom);
  const isCatalogLoading = useAtomValue(catalogLoadingAtom);
  const isDataLoading = useAtomValue(customerDataLoadingAtom);
  const imeis = useAtomValue(myImeisAtom);
  const setMyImeis = useSetAtom(myImeisAtom);
  const setPaymentSuccess = useSetAtom(paymentSuccessNoticeAtom);
  const setHeaderOverride = useSetAtom(pageHeaderOverrideAtom);

  const allPackages = useAtomValue(packagesAtom);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingOrderRef = useRef<number | null>(null);
  const stopPollRef = useRef<(() => void) | null>(null);

  const imei = imeis.find((i) => i.id === imeiId);
  const target = useMemo(
    () => (imei ? resolveTargetPackage(imei, allPackages, { isProxy: false }) : null),
    [imei, allPackages],
  );
  const pkg = target?.pkg;
  const isFree = target?.mode === "free";

  useEffect(() => {
    if (isAuthPending || isCatalogLoading || isDataLoading) return;
    if (!customer || !imei) {
      navigate("/my-imei", { replace: true });
    }
  }, [isAuthPending, isCatalogLoading, isDataLoading, customer, imei, navigate]);

  useEffect(() => {
    if (isFree) {
      setHeaderOverride({ title: "Kích hoạt gói miễn phí" });
    } else {
      setHeaderOverride({});
    }
    return () => setHeaderOverride({});
  }, [isFree, setHeaderOverride]);

  useEffect(() => {
    if (!customer) return;
    const finishSuccess = async (orderId: number) => {
      stopPollRef.current?.();
      stopPollRef.current = null;
      pendingOrderRef.current = null;
      const fresh = await fetchMyIMEIs(customer.id);
      setMyImeis(fresh);
      setPaymentSuccess({ orderId, kind: "imei" });
      navigate("/", { replace: true });
    };

    const unlisten = listenPaymentEvents(async (result) => {
      const orderId = pendingOrderRef.current;
      if (!orderId) return;

      switch (result.resultCode) {
        case 1: {
          await finishSuccess(orderId);
          break;
        }
        case 0:
          setError("Đơn hàng đang được xử lý. Hệ thống sẽ cập nhật khi có kết quả.");
          setSubmitting(false);
          stopPollRef.current?.();
          stopPollRef.current = pollOrderPaid({ orderId }, () => {
            void finishSuccess(orderId);
          });
          break;
        case -1:
          pendingOrderRef.current = null;
          setError(result.message ?? "Thanh toán thất bại. Vui lòng thử lại.");
          setSubmitting(false);
          break;
        case -2:
          pendingOrderRef.current = null;
          setError(null);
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
  }, [customer, navigate, setMyImeis, setPaymentSuccess]);

  if (isAuthPending || isCatalogLoading || (isDataLoading && !imei)) {
    return (
      <Page noBottomNavSpace>
        <div className="px-base py-xxl text-center text-[14px] text-muted">
          Đang tải thông tin gói cước...
        </div>
      </Page>
    );
  }

  if (!customer || !imei) return null;

  if (!pkg) {
    return (
      <Page noBottomNavSpace>
        <div className="px-base py-xxl text-center space-y-4">
          <div className="text-[18px] font-bold text-ink">SIM chưa có gói cước khả dụng</div>
          <p className="text-[14px] text-muted">
            SIM {displayImei(imei.imei_number)} hiện chưa có gói cước phù hợp để kích hoạt hoặc gia hạn.
          </p>
          <div className="space-y-2 pt-2">
            <Button fullWidth onClick={openSupportChat}>
              Liên hệ hỗ trợ
            </Button>
            <Button
              fullWidth
              variant="ghost"
              onClick={() => navigate(`/my-imei/${imei.id}`, { replace: true })}
            >
              Quay lại
            </Button>
          </div>
        </div>
      </Page>
    );
  }

  const expiryPreview = previewExpiry(imei.status, imei.expiry_date, pkg, Date.now(), {
    activationDate: imei.activation_date,
    isFree,
  });

  const onPay = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const { order_id, zmpOrderId } = await startImeiPayment({
        customer_id: customer.id,
        imei_id: imei.id,
        package_id: pkg.id,
        onOrderCreated: (id) => {
          pendingOrderRef.current = id;
        },
      });

      if (!zmpOrderId) {
        const fresh = await fetchMyIMEIs(customer.id);
        setMyImeis(fresh);
        setPaymentSuccess({ orderId: order_id, kind: "imei" });
        navigate("/", { replace: true });
        return;
      }

      pendingOrderRef.current = order_id;
    } catch (err: any) {
      console.error("[checkout] Create order failed:", err);
      setError(err?.message ?? "Thanh toán thất bại. Vui lòng thử lại.");
      setSubmitting(false);
    }
  };

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-[calc(112px+env(safe-area-inset-bottom))]">
        {/* Gói cước + IMEI + Hạn sử dụng mới */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Gói cước</h2>

          <div className="flex items-center gap-3 pb-3.5 border-b border-hairline-soft">
            <span className="w-10 h-10 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Simcard1 size={20} variant="Linear" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-bold text-ink">{pkg.name}</div>
              <div className="text-[12px] text-muted mt-0.5">
                {pkg.duration_days === 0
                  ? pkg.type === "fixed_expiry"
                    ? "Hạn sử dụng cố định"
                    : "Sử dụng vĩnh viễn"
                  : `${pkg.duration_days} ngày sử dụng`}
                {isFree ? " · 0 ₫" : ""}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2 text-[14px] leading-[1.4]">
            <Row label="Mã IMEI" value={displayImei(imei.imei_number)} mono strong />
            {!isFree && (
              <Row label="Giá gói cước" value={formatVND(pkg.price)} strong />
            )}
            <Row label="Hạn sử dụng mới" value={expiryPreview.inlineText} strong />
          </div>
        </section>

        {/* Tóm tắt */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Tóm tắt</h2>
          <div className="space-y-2 text-[14px] leading-[1.4]">
            <Row
              label={isFree ? "Gói cước" : "Giá gói cước"}
              value={isFree ? "Miễn phí" : formatVND(pkg.price)}
              strong
            />
            <Row label="Thuế & phí" value={formatVND(0)} strong />
          </div>
          <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[15px] font-bold text-ink">Tổng cộng</span>
            <span className="text-[18px] font-bold text-ink tabular-nums">
              {isFree ? "0 ₫" : formatVND(pkg.price)}
            </span>
          </div>
        </section>

        {isFree ? (
          <div className="rounded-[14px] bg-info-bg p-3.5 flex items-center gap-2.5 text-[13px] leading-[1.45] text-info-text">
            <InfoCircle size={18} variant="Linear" className="shrink-0" />
            <span>Gói miễn phí chỉ áp dụng một lần cho mỗi IMEI.</span>
          </div>
        ) : (
          <p className="text-[12px] leading-[1.5] text-muted px-1">
            Bằng việc thanh toán, bạn đồng ý với điều khoản dịch vụ và chính sách gia hạn gói cước.
          </p>
        )}

        {error && (
          <div className="px-4 py-3 rounded-[14px] bg-danger-bg text-danger-text text-[13px] leading-[1.45]">
            {error}
          </div>
        )}
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
        {isFree ? (
          <Button fullWidth onClick={onPay} disabled={submitting}>
            {submitting ? "Đang xử lý..." : "Kích hoạt ngay"}
          </Button>
        ) : (
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="text-[12px] text-muted">Thanh toán</div>
              <div className="text-[20px] leading-[1.2] font-bold text-ink tabular-nums">
                {formatVND(pkg.price)}
              </div>
            </div>
            <Button onClick={onPay} disabled={submitting} className="flex-[1.3]">
              {submitting ? "Đang xử lý..." : "Thanh toán"}
            </Button>
          </div>
        )}
      </div>
    </Page>
  );
}

function Row({
  label,
  value,
  strong,
  mono,
}: {
  label: string;
  value: string;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-md">
      <span className="text-muted shrink-0">{label}</span>
      <span
        className={`text-right tabular-nums ${
          strong ? "font-bold text-ink" : "text-ink"
        } ${mono ? "font-mono" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
