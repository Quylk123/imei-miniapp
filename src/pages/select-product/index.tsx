import { ArrowLeft2, Box1, InfoCircle, TickSquare, Warning2 } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useNavigate } from "zmp-ui";

import Button from "@/components/ui/button";
import {
  fetchLinkableProducts,
  fetchMyIMEIs,
  linkIMEI,
  type LinkableProduct,
} from "@/data/supabase";
import { displayImei } from "@/lib/format";
import { isFreePackage, isPackageSelectable } from "@/lib/imei-package";
import { startImeiPayment } from "@/services/payment";
import { authPendingAtom, customerAtom, myImeisAtom } from "@/state/atoms";

const ZALO_ACTION_RESERVED = 96;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

type Step = "loading" | "list" | "empty" | "linking" | "error";

interface ErrorInfo {
  title: string;
  description: string;
  canRetry?: boolean;
}

export default function SelectProductPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const imeiNumber = searchParams.get("imei") ?? "";

  const customer = useAtomValue(customerAtom);
  const isAuthLoading = useAtomValue(authPendingAtom);
  const setMyImeis = useSetAtom(myImeisAtom);

  const [step, setStep] = useState<Step>("loading");
  const [products, setProducts] = useState<LinkableProduct[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!customer) {
      navigate("/auth", {
        replace: true,
        state: {
          redirectTo: `/select-product?imei=${encodeURIComponent(imeiNumber)}`,
          reason: "Vui lòng đăng nhập để liên kết SIM",
        },
      });
      return;
    }
    if (!imeiNumber) {
      setError({
        title: "Thiếu thông tin SIM",
        description: "Vui lòng quét lại mã QR.",
      });
      setStep("error");
      return;
    }

    setStep("loading");
    fetchLinkableProducts()
      .then((list) => {
        setProducts(list);
        setStep(list.length === 0 ? "empty" : "list");
      })
      .catch((err) => {
        console.error("[select-product] fetch failed:", err);
        setError({
          title: "Không thể tải danh sách",
          description:
            err instanceof Error ? err.message : "Lỗi kết nối. Vui lòng thử lại.",
          canRetry: true,
        });
        setStep("error");
      });
  }, [isAuthLoading, customer, imeiNumber, navigate]);

  const handleConfirm = async () => {
    if (!customer || !selectedId || !imeiNumber) return;
    setSubmitting(true);
    setStep("linking");
    try {
      const result = await linkIMEI(imeiNumber, customer.id, selectedId);
      const fresh = await fetchMyIMEIs(customer.id);
      setMyImeis(fresh);

      const imeiId: string = result.imei.id;

      const canAutoActivateFree =
        result.imei.status === "pending_activation" &&
        (!result.imei.expiry_date || new Date(result.imei.expiry_date).getTime() > Date.now());
      const freePkg = canAutoActivateFree
        ? (result.eligible_packages ?? []).find(
            (p) => isPackageSelectable(p) && isFreePackage(p),
          )
        : undefined;
      if (freePkg) {
        try {
          const payRes = await startImeiPayment({
            customer_id: customer.id,
            imei_id: imeiId,
            package_id: freePkg.id,
          });
          const reFresh = await fetchMyIMEIs(customer.id);
          setMyImeis(reFresh);
          navigate(`/orders/${payRes.order_id}/success`, { replace: true });
          return;
        } catch (autoErr) {
          console.warn("[select-product] auto-activate free pkg failed:", autoErr);
        }
      }

      navigate(`/my-imei/${imeiId}/checkout`, { replace: true });
    } catch (err) {
      console.error("[select-product] link failed:", err);
      const msg = err instanceof Error ? err.message : "Không thể liên kết SIM.";
      if (msg.includes("Already linked")) {
        setError({
          title: "QR đã được liên kết",
          description: "SIM này đã được liên kết bởi tài khoản khác.",
        });
      } else {
        setError({
          title: "Liên kết thất bại",
          description: msg,
          canRetry: true,
        });
      }
      setStep("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header
        className="sticky top-0 z-30 bg-surface text-ink border-b border-hairline-soft"
        style={{ paddingTop: SAFE_TOP }}
      >
        <div
          className="flex items-center gap-xs"
          style={{
            minHeight: "64px",
            paddingLeft: "4px",
            paddingRight: `${ZALO_ACTION_RESERVED}px`,
          }}
        >
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Quay lại"
            className="w-11 h-11 flex items-center justify-center rounded-full text-ink active:bg-surface-subtle transition-colors shrink-0"
          >
            <ArrowLeft2 size={22} variant="Linear" />
          </button>
          <div className="flex-1 text-[17px] leading-[1.3] font-bold text-ink truncate">
            Liên kết SIM 5G
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col px-base py-4">
        {step === "loading" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-brand-soft flex items-center justify-center mx-auto">
              <span className="w-6 h-6 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
            </div>
            <p className="text-[16px] font-bold text-ink">Đang tải sản phẩm...</p>
          </div>
        )}

        {step === "empty" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 w-full max-w-[320px] mx-auto">
            <div className="w-16 h-16 rounded-[20px] bg-surface-subtle text-muted flex items-center justify-center mx-auto">
              <Box1 size={32} variant="Linear" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-ink">Chưa có sản phẩm khả dụng</h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                Hệ thống chưa có sản phẩm nào để liên kết SIM. Vui lòng liên hệ cửa hàng.
              </p>
            </div>
          </div>
        )}

        {step === "linking" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-brand-soft flex items-center justify-center mx-auto">
              <span className="w-6 h-6 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
            </div>
            <p className="text-[16px] font-bold text-ink">Đang liên kết SIM...</p>
            <p className="text-[13px] text-muted">Vui lòng chờ trong giây lát</p>
          </div>
        )}

        {step === "error" && error && (
          <div className="flex-1 flex flex-col items-center justify-center text-center w-full max-w-[320px] mx-auto space-y-4">
            <div className="w-16 h-16 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
              <Warning2 size={30} variant="Bold" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-ink">{error.title}</h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                {error.description}
              </p>
            </div>
          </div>
        )}

        {step === "list" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-[26px] leading-[1.22] font-bold text-ink tracking-[-0.4px]">
                SIM này dùng cho sản phẩm nào?
              </h1>
              <p className="text-[13px] leading-[1.45] text-muted mt-1">
                Chọn thiết bị bạn đang gắn SIM vào.
              </p>
            </div>

            <div className="rounded-[14px] bg-brand-soft px-4 py-3 flex items-center gap-2.5 text-[13px] font-semibold text-brand-strong">
              <InfoCircle size={18} variant="Linear" className="shrink-0" />
              <span className="truncate font-mono">
                Mã IMEI · {displayImei(imeiNumber)}
              </span>
            </div>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-2 shadow-card space-y-1">
              {products.map((p) => {
                const isSelected = selectedId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-[14px] text-left transition-colors ${
                      isSelected ? "bg-brand-soft" : "active:bg-surface-soft"
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-surface text-brand shadow-card"
                          : "bg-surface-subtle text-muted"
                      }`}
                    >
                      <Box1 size={18} variant="Linear" />
                    </span>
                    <span
                      className={`flex-1 text-[14px] leading-[1.35] font-bold ${
                        isSelected ? "text-brand-strong" : "text-ink"
                      }`}
                    >
                      {p.name}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-[6px] border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "border-brand bg-brand text-white"
                          : "border-hairline bg-surface"
                      }`}
                    >
                      {isSelected && <TickSquare size={12} variant="Bold" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {step === "list" && (
          <Button
            fullWidth
            onClick={handleConfirm}
            disabled={!selectedId || submitting}
          >
            {submitting ? "Đang xử lý..." : "Xác nhận liên kết"}
          </Button>
        )}

        {step === "empty" && (
          <Button fullWidth variant="ghost" onClick={() => navigate("/", { replace: true })}>
            Về trang chủ
          </Button>
        )}

        {step === "error" && error?.canRetry && (
          <Button fullWidth onClick={() => window.location.reload()}>
            Thử lại
          </Button>
        )}

        {step === "error" && !error?.canRetry && (
          <Button fullWidth variant="ghost" onClick={() => navigate("/", { replace: true })}>
            Về trang chủ
          </Button>
        )}
      </div>
    </div>
  );
}
