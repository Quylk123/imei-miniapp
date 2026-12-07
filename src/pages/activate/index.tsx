import {
  ArrowLeft2,
  ArrowRight2,
  Box1,
  Call,
  Clock,
  InfoCircle,
  ScanBarcode,
  ShieldTick,
  Simcard1,
  User,
  Warning2,
} from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useNavigate } from "zmp-ui";

import Button from "@/components/ui/button";
import { linkLegacyIMEI, lookupIMEI, requestIMEITransfer } from "@/data/supabase";
import { daysUntil, displayImei, formatExpiry } from "@/lib/format";
import { openSupportChat } from "@/lib/support";
import {
  authPendingAtom,
  customerAtom,
  refreshCustomerDataAtom,
} from "@/state/atoms";

const ZALO_ACTION_RESERVED = 96;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

type ActivateStep =
  | "loading"
  | "imei_info"
  | "legacy_link"
  | "transfer_choice"
  | "transfer_confirm"
  | "transfer_pending"
  | "error";

interface ErrorInfo {
  title: string;
  description: string;
  canRetry?: boolean;
}

interface ImeiPreview {
  id: string;
  imei_number: string;
  status?: string;
  expiry_date?: string | null;
  active_package_name?: string | null;
  product_name?: string | null;
  can_transfer?: boolean;
  can_renew?: boolean;
  can_claim?: boolean;
  pending_transfer_request_id?: string | null;
  is_legacy?: boolean;
}

function statusLabel(status?: string): { label: string; tone: "ok" | "warn" | "muted" } {
  switch (status) {
    case "activated":
      return { label: "Đang hoạt động", tone: "ok" };
    case "pending_activation":
      return { label: "Chờ kích hoạt", tone: "muted" };
    case "locked":
      return { label: "Đã khóa — hết hạn", tone: "warn" };
    default:
      return { label: status ?? "", tone: "muted" };
  }
}

export default function ActivatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const imeiNumber = searchParams.get("imei") ?? "";

  const customer = useAtomValue(customerAtom);
  const isAuthLoading = useAtomValue(authPendingAtom);
  const refreshCustomerData = useSetAtom(refreshCustomerDataAtom);

  const [step, setStep] = useState<ActivateStep>("loading");
  const [imei, setImei] = useState<ImeiPreview | null>(null);
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [transferNote, setTransferNote] = useState("");
  const [transferError, setTransferError] = useState("");
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!customer) {
      navigate("/auth", {
        replace: true,
        state: {
          redirectTo: `/activate?imei=${encodeURIComponent(imeiNumber)}`,
          reason: "Đăng nhập để kích hoạt SIM của bạn",
        },
      });
    }
  }, [isAuthLoading, customer, imeiNumber, navigate]);

  useEffect(() => {
    if (isAuthLoading || !customer) return;

    if (!imeiNumber) {
      setError({
        title: "Mã QR không hợp lệ",
        description: "Không tìm thấy thông tin SIM từ mã QR. Vui lòng thử quét lại.",
      });
      setStep("error");
      return;
    }

    setStep("loading");
    lookupIMEI(imeiNumber)
      .then((result) => {
        if (!result.exists) {
          setError({
            title: "Không tìm thấy SIM",
            description: `Mã IMEI "${displayImei(imeiNumber)}" không tồn tại trong hệ thống.`,
          });
          setStep("error");
          return;
        }

        if (result.ownership === "unavailable") {
          if (result.reason === "recalled") {
            setError({
              title: "Mã QR không còn hiệu lực",
              description: "SIM này đã bị thu hồi. Vui lòng liên hệ hỗ trợ.",
            });
          } else {
            setError({
              title: "SIM chưa sẵn sàng",
              description: "SIM này chưa được phân phối. Vui lòng liên hệ đại lý.",
            });
          }
          setStep("error");
          return;
        }

        if (result.ownership === "mine" && result.imei_id) {
          navigate(`/my-imei/${result.imei_id}`, { replace: true });
          return;
        }

        if (result.ownership === "unowned" && result.imei_id) {
          setImei({ id: result.imei_id, imei_number: imeiNumber });
          setStep("imei_info");
          return;
        }

        if (result.ownership === "legacy_unlinked" && result.imei_id) {
          setImei({
            id: result.imei_id,
            imei_number: imeiNumber,
            status: result.status,
            expiry_date: result.expiry_date ?? null,
            active_package_name: result.active_package_name ?? null,
            product_name: result.product_name ?? null,
            can_claim: result.can_claim === true,
            can_transfer: result.can_transfer === true,
            can_renew: false,
            pending_transfer_request_id: result.pending_transfer_request_id ?? null,
            is_legacy: true,
          });
          setTransferConfirmed(false);
          setStep(result.pending_transfer_request_id ? "transfer_pending" : "legacy_link");
          return;
        }

        if (result.ownership === "other") {
          if (!result.imei_id || (!result.can_transfer && !result.can_renew)) {
            setError({
              title: "Không thể tiếp tục",
              description: `Trạng thái SIM hiện tại không cho phép thao tác (${result.status}).`,
            });
            setStep("error");
            return;
          }
          setImei({
            id: result.imei_id,
            imei_number: imeiNumber,
            status: result.status,
            expiry_date: result.expiry_date ?? null,
            active_package_name: result.active_package_name ?? null,
            product_name: result.product_name ?? null,
            can_transfer: !!result.can_transfer,
            can_renew: !!result.can_renew,
            pending_transfer_request_id: result.pending_transfer_request_id ?? null,
          });
          setTransferConfirmed(false);
          setStep(result.pending_transfer_request_id ? "transfer_pending" : "transfer_choice");
          return;
        }

        setError({
          title: "Không xác định được trạng thái",
          description: "Vui lòng thử lại hoặc liên hệ hỗ trợ.",
          canRetry: true,
        });
        setStep("error");
      })
      .catch((err) => {
        console.error("[activate] Lookup IMEI failed:", err);
        setError({
          title: "Lỗi kết nối",
          description: "Không thể kiểm tra thông tin SIM. Vui lòng thử lại.",
          canRetry: true,
        });
        setStep("error");
      });
  }, [isAuthLoading, customer, imeiNumber, navigate]);

  const handleContinue = () => {
    if (!imei) return;
    navigate(`/select-product?imei=${encodeURIComponent(imei.imei_number)}`, {
      replace: true,
    });
  };

  const handleRetry = () => {
    setError(null);
    setStep("loading");
    window.location.reload();
  };

  const handleRenewForOwner = () => {
    if (!imei) return;
    navigate(`/renew/${imei.id}/checkout?imei=${encodeURIComponent(imei.imei_number)}`);
  };

  const handleChooseTransfer = () => {
    setTransferConfirmed(false);
    setTransferNote("");
    setTransferError("");
    setStep("transfer_confirm");
  };

  const handleTransfer = async () => {
    if (!imei || transferring || !transferConfirmed || !customer) return;
    setTransferring(true);
    setTransferError("");
    try {
      const res = await requestIMEITransfer(imei.imei_number, transferNote);
      setImei((prev) =>
        prev ? { ...prev, pending_transfer_request_id: res.request_id } : prev,
      );
      setStep("transfer_pending");
    } catch (err) {
      setTransferError(
        err instanceof Error ? err.message : "Không thể gửi yêu cầu đổi chủ. Vui lòng thử lại.",
      );
    } finally {
      setTransferring(false);
    }
  };

  const handleLegacyClaim = async () => {
    if (!imei?.can_claim || claiming) return;
    setClaiming(true);
    try {
      const imeiId = await linkLegacyIMEI(imei.imei_number);
      await refreshCustomerData();
      navigate(`/my-imei/${imeiId}`, { replace: true });
    } catch (err) {
      setError({
        title: "Không thể nhận SIM",
        description: err instanceof Error ? err.message : "Vui lòng thử lại sau.",
        canRetry: true,
      });
      setStep("error");
    } finally {
      setClaiming(false);
    }
  };

  const headerTitle =
    step === "legacy_link"
      ? "Nhận SIM khách hàng cũ"
      : step === "transfer_choice"
        ? "Kích hoạt SIM"
        : step === "transfer_confirm"
          ? "Yêu cầu chuyển chủ SIM"
          : step === "transfer_pending"
            ? "Chuyển chủ SIM"
            : "Kích hoạt SIM";

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Header chuẩn VT88 */}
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
            onClick={() => {
              if (step === "transfer_confirm") {
                setStep(imei?.is_legacy ? "legacy_link" : "transfer_choice");
              } else {
                navigate("/", { replace: true });
              }
            }}
            aria-label={step === "transfer_confirm" ? "Quay lại" : "Đóng"}
            className="w-11 h-11 flex items-center justify-center rounded-full text-ink active:bg-surface-subtle transition-colors shrink-0"
          >
            <ArrowLeft2 size={22} variant="Linear" />
          </button>
          <div className="flex-1 text-[17px] leading-[1.3] font-bold text-ink truncate">
            {headerTitle}
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-base py-lg text-center">
        {/* Loading */}
        {step === "loading" && (
          <div className="space-y-3">
            <div className="w-16 h-16 rounded-full bg-brand-soft flex items-center justify-center mx-auto">
              <span className="w-6 h-6 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
            </div>
            <p className="text-[16px] font-bold text-ink">Đang kiểm tra SIM...</p>
            <p className="text-[13px] font-mono text-muted">{displayImei(imeiNumber)}</p>
          </div>
        )}

        {/* IMEI Info — Ready to link */}
        {step === "imei_info" && imei && (
          <div className="w-full max-w-[380px] space-y-5">
            <div className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center mx-auto">
              <ScanBarcode size={30} variant="Linear" />
            </div>

            <div>
              <h1 className="text-[24px] leading-[1.25] font-bold text-ink">Liên kết SIM</h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                Xác nhận liên kết SIM này với tài khoản Zalo của bạn.
              </p>
            </div>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-2.5">
              <div className="text-[15px] font-bold text-ink">Thông tin SIM</div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Mã IMEI</span>
                <span className="font-mono font-bold text-ink">
                  {displayImei(imei.imei_number)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Trạng thái</span>
                <span className="font-semibold text-ink">Chờ liên kết</span>
              </div>
            </div>

            {!customer ? (
              <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-3">
                <div className="text-[15px] font-bold text-ink">Quyền truy cập Zalo</div>
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                    <User size={16} variant="Linear" />
                  </span>
                  <span className="flex-1 text-[13px] font-semibold text-ink">
                    Tên và ảnh đại diện
                  </span>
                  <ArrowRight2 size={14} variant="Linear" className="text-muted" />
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                    <Call size={16} variant="Linear" />
                  </span>
                  <span className="flex-1 text-[13px] font-semibold text-ink">
                    Số điện thoại liên kết Zalo
                  </span>
                  <ArrowRight2 size={14} variant="Linear" className="text-muted" />
                </div>
              </div>
            ) : (
              <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left">
                <div className="text-[12px] font-bold uppercase tracking-[0.3px] text-muted">
                  Tài khoản liên kết
                </div>
                <div className="flex items-center gap-3 mt-2.5">
                  {customer.avatar_url ? (
                    <img
                      src={customer.avatar_url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover bg-surface-subtle"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-brand-soft text-brand flex items-center justify-center">
                      <User size={18} variant="Linear" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-ink truncate">
                      {customer.name}
                    </div>
                    {customer.phone && (
                      <div className="text-[12px] text-muted tabular-nums">
                        {customer.phone}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Legacy Link */}
        {step === "legacy_link" && imei && (
          <div className="w-full max-w-[380px] space-y-5 py-4">
            <div className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center mx-auto">
              <Simcard1 size={30} variant="Linear" />
            </div>
            <div>
              <h1 className="text-[22px] leading-[1.25] font-bold text-ink">
                SIM thuộc dữ liệu khách hàng cũ
              </h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                {imei.can_claim
                  ? "Xác nhận để liên kết SIM này với tài khoản Zalo của bạn."
                  : imei.can_transfer
                    ? "Hãy đăng nhập bằng SĐT đã đăng ký cho SIM này, hoặc gửi yêu cầu đổi chủ nếu bạn mua lại / dùng số Zalo khác."
                    : "Hãy đăng nhập bằng tài khoản Zalo dùng số điện thoại đã đăng ký cho SIM này."}
              </p>
            </div>
            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-2">
              <div className="text-[15px] font-bold text-ink">Thông tin SIM</div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Mã IMEI</span>
                <span className="font-mono font-bold text-ink">
                  {displayImei(imei.imei_number)}
                </span>
              </div>
              {imei.product_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Thiết bị</span>
                  <span className="font-semibold text-ink">{imei.product_name}</span>
                </div>
              )}
              {imei.active_package_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Gói cước</span>
                  <span className="font-semibold text-ink">{imei.active_package_name}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Transfer choice */}
        {step === "transfer_choice" && imei && (
          <div className="w-full max-w-[380px] space-y-5 py-4">
            <div className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center mx-auto">
              <Simcard1 size={30} variant="Linear" />
            </div>

            <div>
              <h1 className="text-[24px] leading-[1.25] font-bold text-ink">
                SIM này đã có chủ
              </h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                Bạn có thể thanh toán giúp chủ hiện tại hoặc gửi yêu cầu đổi chủ.
              </p>
            </div>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-2.5">
              <div className="text-[15px] font-bold text-ink">Thông tin SIM</div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Mã IMEI</span>
                <span className="font-mono font-bold text-ink">
                  {displayImei(imei.imei_number)}
                </span>
              </div>

              {imei.product_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted flex items-center gap-1">
                    <Box1 size={14} variant="Linear" />
                    Thiết bị
                  </span>
                  <span className="font-semibold text-ink">{imei.product_name}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Trạng thái</span>
                <OwnerStatusPill {...statusLabel(imei.status)} />
              </div>

              {imei.active_package_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Gói cước</span>
                  <span className="font-semibold text-ink">{imei.active_package_name}</span>
                </div>
              )}

              {imei.expiry_date && (
                <RemainingTimeRow expiry={imei.expiry_date} status={imei.status} />
              )}
            </div>

            <div className="space-y-3 pt-1">
              {imei.can_renew && (
                <Button fullWidth onClick={handleRenewForOwner}>
                  Thanh toán giúp · giữ chủ hiện tại
                </Button>
              )}
              {imei.can_transfer && (
                <button
                  type="button"
                  onClick={handleChooseTransfer}
                  className="w-full py-2 text-[14px] font-bold text-brand active:opacity-75"
                >
                  Đổi chủ sở hữu SIM
                </button>
              )}
            </div>
          </div>
        )}

        {/* Transfer confirm */}
        {step === "transfer_confirm" && imei && (
          <div className="w-full max-w-[380px] space-y-4 text-left self-start mx-auto">
            <p className="text-[13px] leading-[1.45] text-muted">
              Nhân viên sẽ kiểm tra đơn mua SIM và gọi điện xác minh trước khi chuyển quyền quản lý sang tài khoản của bạn.
            </p>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2">
              <div className="text-[15px] font-bold text-ink">Thông tin SIM</div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Mã IMEI</span>
                <span className="font-mono font-bold text-ink">
                  {displayImei(imei.imei_number)}
                </span>
              </div>
              {imei.active_package_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Gói cước</span>
                  <span className="font-semibold text-ink">{imei.active_package_name}</span>
                </div>
              )}
            </div>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2">
              <div className="text-[15px] font-bold text-ink">Thông tin xác minh</div>
              <label className="block space-y-1.5">
                <span className="text-[12px] font-bold text-ink block">
                  Ghi chú (tùy chọn)
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={transferNote}
                  onChange={(event) => {
                    setTransferNote(event.target.value);
                    setTransferError("");
                  }}
                  placeholder="Nhập mã đơn hoặc thông tin hỗ trợ..."
                  className="w-full rounded-[12px] border border-hairline bg-surface-soft px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-brand focus:bg-surface resize-none"
                />
              </label>
              {transferError && (
                <p role="alert" className="text-[12px] text-danger">
                  {transferError}
                </p>
              )}
            </div>

            <div className="rounded-[14px] bg-warning-bg px-3.5 py-3 flex items-start gap-2 text-[12px] leading-[1.45] text-warning-text">
              <InfoCircle size={16} variant="Linear" className="shrink-0 mt-0.5" />
              <span>
                Sau khi duyệt, chủ cũ sẽ mất quyền quản lý SIM này. Hạn sử dụng và gói cước hiện tại được giữ nguyên.
              </span>
            </div>

            <button
              type="button"
              aria-pressed={transferConfirmed}
              onClick={() => setTransferConfirmed((v) => !v)}
              className={`w-full bg-surface rounded-[18px] border p-4 shadow-card flex items-center gap-3 text-left transition-colors ${
                transferConfirmed ? "border-brand bg-brand-soft/40" : "border-hairline-soft"
              }`}
            >
              <span
                className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 transition-colors ${
                  transferConfirmed
                    ? "bg-brand text-white"
                    : "bg-brand-soft text-brand"
                }`}
              >
                <ShieldTick size={18} variant={transferConfirmed ? "Bold" : "Linear"} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-ink">
                  Tôi xác nhận đây là thiết bị của tôi
                </div>
                <div className="text-[12px] text-muted mt-0.5">
                  Đồng ý gửi yêu cầu nhận quyền quản lý SIM
                </div>
              </div>
              <ArrowRight2 size={16} variant="Linear" className="text-muted shrink-0" />
            </button>
          </div>
        )}

        {/* Transfer pending */}
        {step === "transfer_pending" && imei && (
          <div className="w-full max-w-[380px] space-y-5 py-4">
            <div className="w-16 h-16 rounded-full bg-warning-bg text-accent flex items-center justify-center mx-auto">
              <Clock size={30} variant="Linear" />
            </div>

            <div>
              <h1 className="text-[22px] leading-[1.25] font-bold text-ink">
                Đã gửi yêu cầu đổi chủ
              </h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                Nhân viên sẽ đối chiếu đơn bán SIM và gọi điện xác nhận. Sau khi duyệt, SIM sẽ xuất hiện trong SIM của tôi.
              </p>
            </div>

            <div className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-2">
              <div className="text-[15px] font-bold text-ink">Thông tin SIM</div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">Mã IMEI</span>
                <span className="font-mono font-bold text-ink">
                  {displayImei(imei.imei_number)}
                </span>
              </div>
              {imei.product_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Thiết bị</span>
                  <span className="font-semibold text-ink">{imei.product_name}</span>
                </div>
              )}
              {imei.active_package_name && (
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted">Gói cước</span>
                  <span className="font-semibold text-ink">{imei.active_package_name}</span>
                </div>
              )}
            </div>

            {imei.can_renew && (
              <button
                type="button"
                onClick={handleRenewForOwner}
                className="text-[14px] font-bold text-brand active:opacity-75"
              >
                Thanh toán giúp · giữ chủ hiện tại
              </button>
            )}
          </div>
        )}

        {/* Error */}
        {step === "error" && error && (
          <div className="w-full max-w-[320px] space-y-4">
            <div className="w-16 h-16 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
              <Warning2 size={30} variant="Bold" />
            </div>
            <div>
              <h1 className="text-[22px] leading-[1.25] font-bold text-ink">
                {error.title}
              </h1>
              <p className="text-[14px] leading-[1.5] text-muted mt-1.5">
                {error.description}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom sticky CTA */}
      {step !== "loading" && step !== "transfer_choice" && (
        <div className="bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
          {step === "imei_info" && (
            <Button fullWidth onClick={handleContinue} disabled={isAuthLoading}>
              {isAuthLoading ? "Đang xử lý..." : "Tiếp tục"}
            </Button>
          )}

          {step === "legacy_link" &&
            (imei?.can_claim ? (
              <Button fullWidth onClick={handleLegacyClaim} disabled={claiming}>
                {claiming ? "Đang liên kết..." : "Nhận SIM"}
              </Button>
            ) : (
              <div className="space-y-2">
                {imei?.can_transfer && (
                  <Button fullWidth onClick={handleChooseTransfer}>
                    Đổi chủ sở hữu SIM
                  </Button>
                )}
                <Button fullWidth variant="ghost" onClick={openSupportChat}>
                  Liên hệ hỗ trợ
                </Button>
              </div>
            ))}

          {step === "transfer_confirm" && (
            <Button
              fullWidth
              onClick={handleTransfer}
              disabled={!transferConfirmed || transferring}
            >
              {transferring ? "Đang gửi yêu cầu..." : "Gửi yêu cầu đổi chủ"}
            </Button>
          )}

          {step === "transfer_pending" && (
            <Button fullWidth onClick={() => navigate("/my-imei", { replace: true })}>
              Về SIM của tôi
            </Button>
          )}

          {step === "error" && error?.canRetry && (
            <Button fullWidth onClick={handleRetry}>
              Thử lại
            </Button>
          )}

          {step === "error" && !error?.canRetry && (
            <Button fullWidth variant="ghost" onClick={() => navigate("/", { replace: true })}>
              Về trang chủ
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function OwnerStatusPill({ label, tone }: { label: string; tone: "ok" | "warn" | "muted" }) {
  const toneCls =
    tone === "ok"
      ? "bg-success-bg text-success-text"
      : tone === "warn"
        ? "bg-warning-bg text-warning-text"
        : "bg-surface-subtle text-muted";
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${toneCls}`}>
      {label}
    </span>
  );
}

function RemainingTimeRow({ expiry, status }: { expiry: string; status?: string }) {
  const days = daysUntil(expiry);
  let label: string;
  let tone: "ok" | "warn" = "ok";

  if (status === "locked") {
    label = "Đã hết hạn";
    tone = "warn";
  } else if (days <= 0) {
    label = "Hết hạn hôm nay";
    tone = "warn";
  } else if (days <= 7) {
    label = `Còn ${days} ngày`;
    tone = "warn";
  } else {
    label = `Còn ${days} ngày`;
    tone = "ok";
  }

  return (
    <div className="flex items-center justify-between pt-2 border-t border-hairline-soft">
      <span className="text-[13px] text-muted">Thời hạn còn lại</span>
      <div className="text-right">
        <div
          className={`text-[13px] font-bold ${
            tone === "ok" ? "text-success-text" : "text-warning-text"
          }`}
        >
          {label}
        </div>
        <div className="text-[11px] text-muted">Hết hạn {formatExpiry(expiry)}</div>
      </div>
    </div>
  );
}
