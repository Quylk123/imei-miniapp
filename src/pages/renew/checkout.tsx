import { Box1, InfoCircle } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { lookupIMEI } from "@/data/supabase";
import { displayImei, formatVND } from "@/lib/format";
import { previewExpiry, resolveTargetPackage } from "@/lib/imei-package";
import { listenPaymentEvents, pollOrderPaid, startImeiPayment } from "@/services/payment";
import {
  authPendingAtom,
  catalogLoadingAtom,
  customerAtom,
  packagesAtom,
  paymentSuccessNoticeAtom,
} from "@/state/atoms";

interface BorrowedImei {
  id: string;
  imei_number: string;
  status: string;
  expiry_date: string | null;
  eligible_package_ids: string[];
}

/**
 * Checkout proxy-pay: B trả tiền gói tính phí duy nhất cho IMEI của A.
 * Sau khi thanh toán thành công, IMEI vẫn thuộc A. Order thuộc B.
 */
export default function RenewCheckoutPage() {
  const { imeiId } = useParams<{ imeiId: string }>();
  const [search] = useSearchParams();
  const imeiNumber = search.get("imei") ?? "";
  const navigate = useNavigate();

  const customer = useAtomValue(customerAtom);
  const isAuthLoading = useAtomValue(authPendingAtom);
  const isCatalogLoading = useAtomValue(catalogLoadingAtom);
  const setPaymentSuccess = useSetAtom(paymentSuccessNoticeAtom);
  const allPackages = useAtomValue(packagesAtom);

  const [loading, setLoading] = useState(true);
  const [imei, setImei] = useState<BorrowedImei | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingOrderRef = useRef<number | null>(null);
  const stopPollRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!customer) {
      navigate("/auth", {
        replace: true,
        state: {
          redirectTo: `/renew/${imeiId}/checkout?imei=${encodeURIComponent(imeiNumber)}`,
          reason: "Vui lòng đăng nhập để thanh toán hộ.",
        },
      });
      return;
    }
    if (!imeiId || !imeiNumber) {
      setLookupError("Thiếu thông tin SIM để thanh toán hộ.");
      setLoading(false);
      return;
    }
    setLoading(true);
    lookupIMEI(imeiNumber)
      .then((res) => {
        if (!res.exists || !res.imei_id) {
          setLookupError("Không tìm thấy SIM.");
          return;
        }
        if (res.ownership === "mine") {
          navigate(`/my-imei/${res.imei_id}/checkout`, { replace: true });
          return;
        }
        if (res.ownership !== "other" || !res.can_renew) {
          setLookupError("Không thể thanh toán hộ cho SIM này.");
          return;
        }
        setImei({
          id: res.imei_id,
          imei_number: imeiNumber,
          status: res.status,
          expiry_date: res.expiry_date ?? null,
          eligible_package_ids: res.eligible_package_ids ?? [],
        });
      })
      .catch((err) => {
        console.error("[renew-checkout] lookup failed:", err);
        setLookupError(err instanceof Error ? err.message : "Lỗi kết nối.");
      })
      .finally(() => setLoading(false));
  }, [isAuthLoading, customer, imeiId, imeiNumber, navigate]);

  const target = useMemo(() => {
    if (!imei) return null;
    return resolveTargetPackage(
      {
        status: imei.status,
        expiry_date: imei.expiry_date,
        package_ids: imei.eligible_package_ids,
      },
      allPackages,
      { isProxy: true },
    );
  }, [imei, allPackages]);
  const pkg = target?.pkg;

  // PaymentDone listener — proxy-pay không refresh myImeisAtom của B
  useEffect(() => {
    if (!customer) return;
    const finishSuccess = (orderId: number) => {
      stopPollRef.current?.();
      stopPollRef.current = null;
      pendingOrderRef.current = null;
      setPaymentSuccess({ orderId, kind: "imei" });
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
          setError("Đơn hàng đang được xử lý. Hệ thống sẽ cập nhật khi có kết quả.");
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
  }, [customer, navigate, setPaymentSuccess]);

  if (isAuthLoading || isCatalogLoading || loading || !customer) {
    return (
      <Page>
        <div className="px-base py-xxl text-center text-muted">Đang tải thông tin thanh toán...</div>
      </Page>
    );
  }

  if (lookupError || !imei || !pkg) {
    return (
      <Page>
        <div className="px-base py-xxl text-center space-y-md">
          <p className="text-[16px] text-ink">
            {lookupError ?? "SIM này chưa có gói tính phí khả dụng để thanh toán hộ."}
          </p>
          <Button variant="ghost" onClick={() => navigate("/", { replace: true })}>
            Về trang chủ
          </Button>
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
        setPaymentSuccess({ orderId: order_id, kind: "imei" });
        navigate("/", { replace: true });
        return;
      }
      pendingOrderRef.current = order_id;
    } catch (err: any) {
      console.error("[renew-checkout] create order failed:", err);
      setError(err?.message ?? "Thanh toán thất bại. Vui lòng thử lại.");
      setSubmitting(false);
    }
  };

  return (
    <Page>
      <div className="space-y-lg pb-[calc(112px+env(safe-area-inset-bottom))]">
        <div className="rounded-md bg-brand/5 border border-brand/20 p-base flex items-start gap-sm text-[13px] leading-[1.43] text-ink">
          <InfoCircle size={18} variant="Linear" className="text-brand shrink-0 mt-[1px]" />
          <span>Bạn đang thanh toán hộ. Chủ sở hữu SIM được giữ nguyên.</span>
        </div>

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
              </div>
            </div>
          </div>

          <div className="mt-md pt-md border-t border-hairline-soft space-y-xs text-[14px] leading-[1.43]">
            <Row label="Mã IMEI" value={displayImei(imei.imei_number)} mono />
            <Row label="Giá gói cước" value={formatVND(pkg.price)} strong />
            <Row label="Hạn sử dụng mới" value={expiryPreview.inlineText} strong />
          </div>
        </Section>

        <Section title="Tóm tắt">
          <div className="space-y-xs text-[14px] leading-[1.43]">
            <Row label="Giá gói cước" value={formatVND(pkg.price)} />
            <Row label="Thuế & phí" value={formatVND(0)} />
          </div>
          <div className="mt-sm pt-sm border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[16px] font-semibold text-ink">Tổng cộng</span>
            <span className="text-[20px] leading-[1.2] font-bold text-ink tracking-[-0.18px]">
              {formatVND(pkg.price)}
            </span>
          </div>
        </Section>

        {error && (
          <div className="mx-xs px-base py-sm rounded-md bg-danger/10 text-danger text-[14px] leading-[1.43]">
            {error}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-canvas border-t border-hairline px-base pt-md pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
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
