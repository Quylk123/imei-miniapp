import { InfoCircle, Simcard1 } from "iconsax-react";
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
      <Page noBottomNavSpace>
        <div className="px-base py-xxl text-center text-[14px] text-muted">
          Đang tải thông tin thanh toán...
        </div>
      </Page>
    );
  }

  if (lookupError || !imei || !pkg) {
    return (
      <Page noBottomNavSpace>
        <div className="px-base py-xxl text-center space-y-4">
          <p className="text-[15px] font-semibold text-ink">
            {lookupError ?? "SIM này chưa có gói tính phí khả dụng để thanh toán hộ."}
          </p>
          <Button variant="ghost" onClick={() => navigate("/", { replace: true })}>
            Về trang chủ
          </Button>
        </div>
      </Page>
    );
  }

  const expiryPreview = previewExpiry(imei.status, imei.expiry_date, pkg, Date.now(), {
    isFree: false,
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
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-[calc(112px+env(safe-area-inset-bottom))]">
        <div className="rounded-[14px] bg-info-bg p-3.5 flex items-start gap-2.5 text-[13px] leading-[1.45] text-info-text">
          <InfoCircle size={18} variant="Linear" className="shrink-0 mt-0.5" />
          <span>Bạn đang thanh toán hộ. Chủ sở hữu SIM được giữ nguyên.</span>
        </div>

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
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2 text-[14px] leading-[1.4]">
            <Row label="Mã IMEI" value={displayImei(imei.imei_number)} mono strong />
            <Row label="Giá gói cước" value={formatVND(pkg.price)} strong />
            <Row label="Hạn sử dụng mới" value={expiryPreview.inlineText} strong />
          </div>
        </section>

        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <h2 className="text-[15px] font-bold text-ink mb-3">Tóm tắt</h2>
          <div className="space-y-2 text-[14px] leading-[1.4]">
            <Row label="Giá gói cước" value={formatVND(pkg.price)} strong />
            <Row label="Thuế & phí" value={formatVND(0)} strong />
          </div>
          <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between">
            <span className="text-[15px] font-bold text-ink">Tổng cộng</span>
            <span className="text-[18px] font-bold text-ink tabular-nums">
              {formatVND(pkg.price)}
            </span>
          </div>
        </section>

        {error && (
          <div className="px-4 py-3 rounded-[14px] bg-danger-bg text-danger-text text-[13px] leading-[1.45]">
            {error}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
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
