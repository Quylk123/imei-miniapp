import { Box1, InfoCircle, Simcard1 } from "iconsax-react";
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

  // Guards: chờ bootstrap/catalog/data xong mới điều hướng nếu thiếu auth hoặc IMEI
  useEffect(() => {
    if (isAuthPending || isCatalogLoading || isDataLoading) return;
    if (!customer || !imei) {
      navigate("/my-imei", { replace: true });
    }
  }, [isAuthPending, isCatalogLoading, isDataLoading, customer, imei, navigate]);

  // Đồng bộ tiêu đề header cho gói miễn phí theo thiết kế Figma
  useEffect(() => {
    if (isFree) {
      setHeaderOverride({ title: "Kích hoạt gói miễn phí" });
    } else {
      setHeaderOverride({});
    }
    return () => setHeaderOverride({});
  }, [isFree, setHeaderOverride]);

  // Lắng nghe PaymentDone/PaymentClose từ Zalo Checkout SDK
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
      <Page>
        <div className="px-base py-xxl text-center text-muted">Đang tải thông tin gói cước...</div>
      </Page>
    );
  }

  if (!customer || !imei) return null;

  if (!pkg) {
    return (
      <Page>
        <div className="px-base py-xxl text-center space-y-md">
          <div className="text-[18px] font-semibold text-ink">SIM chưa có gói cước khả dụng</div>
          <p className="text-[14px] text-muted">
            SIM {displayImei(imei.imei_number)} hiện chưa có gói cước phù hợp để kích hoạt hoặc gia hạn.
          </p>
          <div className="space-y-sm pt-sm">
            <Button fullWidth onClick={openSupportChat}>
              Liên hệ hỗ trợ
            </Button>
            <Button fullWidth variant="ghost" onClick={() => navigate(`/my-imei/${imei.id}`, { replace: true })}>
              Quay lại
            </Button>
          </div>
        </div>
      </Page>
    );
  }

  const expiryPreview = previewExpiry(imei.status, imei.expiry_date, pkg);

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
    <Page>
      <div className="space-y-lg pb-[calc(112px+env(safe-area-inset-bottom))]">
        {/* Gói cước + IMEI + Hạn sử dụng mới */}
        <Section icon={<Box1 size={18} variant="Linear" />} title="Gói cước">
          <div className="flex items-start justify-between gap-md">
            <div className="flex-1 min-w-0">
              <div className="text-[16px] leading-[1.25] font-semibold text-ink">
                {pkg.name}
              </div>
              <div className="text-[13px] leading-[1.23] text-muted mt-xxs">
                {pkg.duration_days === 0
                  ? pkg.type === "fixed_expiry"
                    ? "Hạn sử dụng cố định"
                    : "Sử dụng vĩnh viễn"
                  : `${pkg.duration_days} ngày sử dụng`}
                {isFree ? " · 0 ₫" : ""}
              </div>
            </div>
          </div>

          <div className="mt-md pt-md border-t border-hairline-soft space-y-xs text-[14px] leading-[1.43]">
            <Row
              label="Mã IMEI"
              value={displayImei(imei.imei_number)}
              mono
            />
            {!isFree && (
              <Row label="Giá gói cước" value={formatVND(pkg.price)} strong />
            )}
            <Row label="Hạn sử dụng mới" value={expiryPreview.inlineText} strong />
          </div>
        </Section>

        {/* Tóm tắt */}
        <Section icon={<Simcard1 size={18} variant="Linear" />} title="Tóm tắt">
          <div className="space-y-xs text-[14px] leading-[1.43]">
            <Row label={isFree ? "Gói cước" : "Giá gói cước"} value={isFree ? "Miễn phí" : formatVND(pkg.price)} />
            <Row label="Thuế & phí" value={formatVND(0)} />
          </div>
          <div className="mt-sm pt-sm border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[16px] font-semibold text-ink">Tổng cộng</span>
            <span className="text-[20px] leading-[1.2] font-bold text-ink tracking-[-0.18px]">
              {isFree ? "0 ₫" : formatVND(pkg.price)}
            </span>
          </div>
        </Section>

        {isFree ? (
          <div className="rounded-md bg-brand/5 border border-brand/20 p-base flex items-center gap-sm text-[13px] leading-[1.43] text-ink">
            <InfoCircle size={18} variant="Linear" className="text-brand shrink-0" />
            <span>Gói miễn phí chỉ áp dụng một lần cho mỗi IMEI.</span>
          </div>
        ) : (
          <p className="text-[13px] leading-[1.23] text-muted px-xs">
            Bằng việc thanh toán, bạn đồng ý với điều khoản dịch vụ và chính sách
            gia hạn gói cước.
          </p>
        )}

        {error && (
          <div className="mx-xs px-base py-sm rounded-md bg-danger/10 text-danger text-[14px] leading-[1.43]">
            {error}
          </div>
        )}
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-canvas border-t border-hairline px-base pt-md pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
        {isFree ? (
          <Button fullWidth onClick={onPay} disabled={submitting}>
            {submitting ? (
              <span className="flex items-center gap-sm justify-center">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Đang xử lý...
              </span>
            ) : (
              "Kích hoạt ngay"
            )}
          </Button>
        ) : (
          <div className="flex items-center gap-md">
            <div className="flex-1">
              <div className="text-[12px] leading-[1.18] text-muted">Thanh toán</div>
              <div className="text-[18px] leading-[1.25] font-bold text-ink">
                {formatVND(pkg.price)}
              </div>
            </div>
            <Button onClick={onPay} disabled={submitting} className="flex-[1.4]">
              {submitting ? (
                <span className="flex items-center gap-sm justify-center">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Đang xử lý...
                </span>
              ) : (
                "Thanh toán"
              )}
            </Button>
          </div>
        )}
      </div>
    </Page>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border border-hairline p-base">
      <div className="flex items-center gap-sm text-ink mb-sm">
        {icon}
        <h2 className="text-[16px] leading-[1.25] font-semibold">{title}</h2>
      </div>
      {children}
    </section>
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
        className={`text-right ${strong ? "font-semibold text-ink" : "text-ink"} ${mono ? "font-mono" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
