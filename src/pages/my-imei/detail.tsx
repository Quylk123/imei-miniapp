import {
  ArrowRight2,
  Edit2,
  Headphone,
  InfoCircle,
  ScanBarcode,
  Simcard1,
  TickCircle,
  Warning2,
} from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import StatusBadge from "@/components/imei/status-badge";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { updateCustomerNote } from "@/data/supabase";
import { daysUntil, displayImei, formatExpiry } from "@/lib/format";
import { resolveTargetPackage } from "@/lib/imei-package";
import { generateSimQrDataUrl } from "@/lib/qr";
import { openSupportChat } from "@/lib/support";
import { customerAtom, myImeisAtom, packagesAtom, refreshCustomerDataAtom } from "@/state/atoms";
import type { IMEI } from "@/types";

const PENDING_GRACE_DAYS = 60;
const LOCKED_GRACE_DAYS = 60;
const WARN_DAYS = 30;
const DANGER_DAYS = 7;

type Tone = "info" | "warning" | "danger";

interface TimelineMessage {
  tone: Tone;
  primary: string;
  secondary?: string;
}

const daysSince = (iso: string) =>
  Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

function getTimeline(imei: IMEI): TimelineMessage | null {
  if (imei.status === "activated" && imei.expiry_date) {
    const days = daysUntil(imei.expiry_date);
    if (days <= 0) {
      return {
        tone: "danger",
        primary: "Hết hạn hôm nay",
        secondary: "Gia hạn ngay để tiếp tục sử dụng dịch vụ.",
      };
    }
    if (days <= DANGER_DAYS) {
      return {
        tone: "danger",
        primary: `Hết hạn trong ${days} ngày`,
        secondary: `Hết hạn ${formatExpiry(imei.expiry_date)}. Gia hạn ngay để không bị gián đoạn.`,
      };
    }
    if (days <= WARN_DAYS) {
      return {
        tone: "warning",
        primary: `Sắp hết hạn · còn ${days} ngày`,
        secondary: `Hết hạn ${formatExpiry(imei.expiry_date)}. Gia hạn sớm để duy trì dịch vụ.`,
      };
    }
    return null;
  }

  if (imei.status === "pending_activation") {
    if (imei.expiry_date) {
      const days = daysUntil(imei.expiry_date);
      const startInfo = imei.activation_date
        ? ` (tính từ ${formatExpiry(imei.activation_date)})`
        : "";
      if (days <= 0) {
        return {
          tone: "danger",
          primary: "Hạn sử dụng đã kết thúc",
          secondary: "SIM đã hết thời hạn ban đầu. Vui lòng gia hạn gói cước để tiếp tục sử dụng.",
        };
      }
      return {
        tone: days <= DANGER_DAYS ? "danger" : days <= WARN_DAYS ? "warning" : "info",
        primary: `SIM đang tính hạn · còn ${days} ngày`,
        secondary: `Hạn đến ${formatExpiry(imei.expiry_date)}${startInfo}. Kích hoạt để hoàn tất liên kết gói cước.`,
      };
    }
    if (!imei.linked_at) {
      return {
        tone: "info",
        primary: "Kích hoạt gói cước để bắt đầu sử dụng",
        secondary: "Vui lòng kích hoạt gói cước để bắt đầu sử dụng.",
      };
    }
    const left = PENDING_GRACE_DAYS - daysSince(imei.linked_at);
    if (left <= 0) {
      return {
        tone: "danger",
        primary: "Đã quá hạn liên kết",
        secondary: `SIM có thể đã bị thu hồi do không kích hoạt trong ${PENDING_GRACE_DAYS} ngày. Liên hệ hỗ trợ nếu cần.`,
      };
    }
    if (left <= DANGER_DAYS) {
      return {
        tone: "danger",
        primary: `Sắp bị thu hồi · còn ${left} ngày`,
        secondary: `SIM sẽ tự động thu hồi nếu không kích hoạt gói trong ${left} ngày tới.`,
      };
    }
    if (left <= WARN_DAYS) {
      return {
        tone: "warning",
        primary: `Còn ${left} ngày để kích hoạt`,
        secondary: `SIM sẽ tự động thu hồi sau ${PENDING_GRACE_DAYS} ngày kể từ liên kết nếu không kích hoạt.`,
      };
    }
    return {
      tone: "info",
      primary: `Còn ${left} ngày để kích hoạt`,
      secondary: "Kích hoạt gói cước để bắt đầu sử dụng dịch vụ.",
    };
  }

  if (imei.status === "locked" && imei.expiry_date) {
    const expiredDays = -daysUntil(imei.expiry_date);
    const left = LOCKED_GRACE_DAYS - expiredDays;
    if (left <= 0) {
      return {
        tone: "danger",
        primary: "Đã quá hạn gia hạn",
        secondary: `SIM có thể đã bị thu hồi vĩnh viễn do quá ${LOCKED_GRACE_DAYS} ngày không gia hạn. Liên hệ hỗ trợ.`,
      };
    }
    if (left <= DANGER_DAYS) {
      return {
        tone: "danger",
        primary: `Sắp bị thu hồi vĩnh viễn · còn ${left} ngày`,
        secondary: `Hết hạn từ ${formatExpiry(imei.expiry_date)}. Gia hạn ngay để khôi phục dịch vụ.`,
      };
    }
    if (left <= WARN_DAYS) {
      return {
        tone: "warning",
        primary: `Đã hết hạn · còn ${left} ngày trước khi thu hồi`,
        secondary: `Hết hạn từ ${formatExpiry(imei.expiry_date)}. Gia hạn để khôi phục dịch vụ.`,
      };
    }
    return {
      tone: "warning",
      primary: "SIM đã hết hạn",
      secondary: `Hết hạn từ ${formatExpiry(imei.expiry_date)}. Gia hạn ngay để khôi phục dịch vụ.`,
    };
  }

  if (imei.status === "recalled") {
    return {
      tone: "danger",
      primary: "SIM đã bị huỷ",
      secondary: "Vui lòng liên hệ hỗ trợ để được đổi SIM mới và tiếp tục sử dụng dịch vụ.",
    };
  }

  return null;
}

const toneStyle: Record<Tone, string> = {
  info: "bg-info-bg text-info-text",
  warning: "bg-warning-bg text-warning-text",
  danger: "bg-danger-bg text-danger-text",
};

function TimelineCard({ tone, primary, secondary }: TimelineMessage) {
  const Icon = tone === "info" ? InfoCircle : Warning2;
  return (
    <section className={`rounded-[16px] p-4 flex gap-3 ${toneStyle[tone]}`}>
      <span className="shrink-0 mt-0.5">
        <Icon size={20} variant="Linear" />
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[14px] leading-[1.35] font-bold">{primary}</div>
        {secondary && (
          <p className="text-[12px] leading-[1.45] opacity-90 mt-1">{secondary}</p>
        )}
      </div>
    </section>
  );
}

const CUSTOMER_NOTE_MAX = 500;

function SimQrCard({ imeiNumber }: { imeiNumber: string }) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setQrUrl(null);
    setError(false);
    generateSimQrDataUrl(imeiNumber)
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [imeiNumber]);

  return (
    <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
          <ScanBarcode size={18} variant="Linear" />
        </span>
        <h2 className="text-[15px] font-bold text-ink">Mã QR của SIM</h2>
      </div>
      <p className="text-[13px] leading-[1.45] text-muted">
        Người nhận quét mã để tra cứu SIM hoặc gửi yêu cầu chuyển chủ.
      </p>
      <div className="rounded-[18px] bg-brand-soft/65 p-5 flex flex-col items-center">
        <div className="w-[180px] h-[180px] rounded-[16px] bg-surface shadow-card flex items-center justify-center p-2.5">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`Mã QR của SIM ${displayImei(imeiNumber)}`}
              className="w-full h-full object-contain"
            />
          ) : error ? (
            <span className="text-[12px] text-muted">Không tạo được mã QR</span>
          ) : (
            <span className="w-5 h-5 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
          )}
        </div>
        <div className="mt-3 font-mono text-[12px] font-semibold text-brand-strong">
          imei: {displayImei(imeiNumber)}
        </div>
      </div>
    </section>
  );
}

export default function ImeiDetailPage() {
  const { imeiId } = useParams<{ imeiId: string }>();
  const navigate = useNavigate();
  const imeis = useAtomValue(myImeisAtom);
  const allPackages = useAtomValue(packagesAtom);
  const setImeis = useSetAtom(myImeisAtom);
  const refreshCustomerData = useSetAtom(refreshCustomerDataAtom);
  const customer = useAtomValue(customerAtom);
  const imei = imeis.find((i) => i.id === imeiId && i.status !== "recalled");

  const [isEditingNote, setIsEditingNote] = useState(false);
  const [tempNote, setTempNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const noteInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (customer && imeiId) void refreshCustomerData();
  }, [customer, imeiId, refreshCustomerData]);

  useEffect(() => {
    if (!isEditingNote) return;
    const timer = setTimeout(() => {
      noteInputRef.current?.focus({ preventScroll: true });
    }, 120);
    return () => clearTimeout(timer);
  }, [isEditingNote]);

  if (!imei) {
    return (
      <Page noBottomNavSpace>
        <div className="py-xxl text-center text-[14px] text-muted">
          Không tìm thấy SIM.
        </div>
      </Page>
    );
  }

  const remaining = daysUntil(imei.expiry_date);
  const timeline = getTimeline(imei);
  const targetPackage = resolveTargetPackage(imei, allPackages, { isProxy: false });

  const needsAction = imei.status === "pending_activation" || imei.status === "locked";
  const canCheckout = needsAction && Boolean(targetPackage);
  const ctaLabel =
    imei.status === "pending_activation"
      ? targetPackage?.mode === "free"
        ? "Kích hoạt gói miễn phí"
        : "Thanh toán kích hoạt"
      : "Gia hạn gói cước";

  const goCheckout = () => navigate(`/my-imei/${imei.id}/checkout`);

  const startEditNote = () => {
    setTempNote(imei.customer_note ?? "");
    setIsEditingNote(true);
  };

  const cancelEditNote = () => {
    setIsEditingNote(false);
    setTempNote("");
  };

  const saveNote = async () => {
    setSavingNote(true);
    try {
      const trimmed = tempNote.trim() || null;
      await updateCustomerNote(imei.id, trimmed);
      setImeis((prev) =>
        prev.map((i) =>
          i.id === imei.id ? { ...i, customer_note: trimmed ?? undefined } : i,
        ),
      );
      setIsEditingNote(false);
    } catch (err) {
      console.error("Failed to save customer note:", err);
    } finally {
      setSavingNote(false);
    }
  };

  const isActivatedWithPackage =
    imei.status === "activated" && Boolean(imei.active_package_name);
  const showTimelineBanner =
    timeline && !(isActivatedWithPackage && remaining <= WARN_DAYS);

  const metricToneBg =
    remaining <= DANGER_DAYS
      ? "bg-danger-bg text-danger-text"
      : remaining <= WARN_DAYS
        ? "bg-warning-bg text-warning-text"
        : "bg-success-bg text-success-text";

  return (
    <Page noBottomNavSpace>
      <div className={`space-y-4 ${canCheckout ? "pb-[calc(96px+env(safe-area-inset-bottom))]" : "pb-6"}`}>
        {/* Blue Gradient IMEI Hero Card */}
        <section className="vt88-hero-gradient rounded-[20px] p-5 text-white relative overflow-hidden shadow-card">
          <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-4 -top-4 w-28 h-28 rounded-full border border-white/15" />

          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-surface text-brand flex items-center justify-center shrink-0">
                <Simcard1 size={18} variant="Linear" />
              </span>
              <span className="text-[13px] font-semibold text-white/90">Mã IMEI</span>
            </div>
            <StatusBadge status={imei.status} />
          </div>

          <div className="relative mt-3.5 text-[22px] leading-[1.2] font-bold font-mono tracking-[0.5px] tabular-nums break-all">
            {displayImei(imei.imei_number)}
          </div>

          {imei.product_name && (
            <div className="relative mt-3.5 pt-3 border-t border-white/20">
              <div className="text-[11px] font-medium text-white/75">
                Thiết bị sử dụng SIM
              </div>
              <div className="text-[14px] font-bold text-white mt-0.5">
                {imei.product_name}
              </div>
            </div>
          )}
        </section>

        {/* Gói đang sử dụng */}
        {isActivatedWithPackage && (
          <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-3">
            <div>
              <div className="text-[12px] font-medium text-muted">Gói đang sử dụng</div>
              <div className="text-[18px] leading-[1.3] font-bold text-ink mt-0.5">
                {imei.active_package_name}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className={`rounded-[14px] p-3 ${metricToneBg}`}>
                <div className="text-[11px] font-semibold opacity-85">Còn lại</div>
                <div className="text-[18px] font-bold tabular-nums mt-0.5">
                  {remaining > 36500
                    ? "Trọn đời"
                    : remaining > 0
                      ? `${remaining} ngày`
                      : "Hết hạn"}
                </div>
              </div>
              <div className="rounded-[14px] p-3 bg-surface-subtle text-ink">
                <div className="text-[11px] font-semibold text-muted">Ngày hết hạn</div>
                <div className="text-[18px] font-bold tabular-nums mt-0.5">
                  {remaining > 36500 ? "Vĩnh viễn" : formatExpiry(imei.expiry_date)}
                </div>
              </div>
            </div>

            {remaining <= WARN_DAYS && (
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-warning-text">
                <InfoCircle size={15} variant="Linear" className="shrink-0" />
                <span>Gia hạn để tránh gián đoạn dịch vụ.</span>
              </div>
            )}

            {remaining <= 90 && targetPackage && (
              <Button fullWidth onClick={goCheckout}>
                Gia hạn sớm
              </Button>
            )}
          </section>
        )}

        {/* Timeline cảnh báo khi pending / locked / recalled */}
        {showTimelineBanner && timeline && <TimelineCard {...timeline} />}

        {/* Ghi chú của tôi (Accordion đóng/mở mượt) */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-medium text-muted">Ghi chú của tôi</div>
              <div
                aria-hidden={isEditingNote}
                className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isEditingNote
                    ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                    : "grid-rows-[1fr] opacity-100"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="text-[14px] leading-[1.45] font-bold text-ink mt-0.5 whitespace-pre-wrap">
                    {imei.customer_note ? (
                      imei.customer_note
                    ) : (
                      <span className="font-normal text-muted-soft">Chưa có ghi chú</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div
              aria-hidden={isEditingNote}
              className={`shrink-0 transition-opacity duration-200 ${
                isEditingNote ? "opacity-0 pointer-events-none" : "opacity-100"
              }`}
            >
              <button
                type="button"
                tabIndex={isEditingNote ? -1 : 0}
                onClick={startEditNote}
                className="h-9 px-3.5 rounded-[12px] bg-brand-soft text-brand text-[13px] font-bold inline-flex items-center gap-1 active:opacity-80"
              >
                <Edit2 size={14} variant="Linear" />
                {imei.customer_note ? "Sửa" : "Thêm"}
              </button>
            </div>
          </div>

          <div
            aria-hidden={!isEditingNote}
            className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isEditingNote
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`mt-2.5 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isEditingNote ? "translate-y-0" : "-translate-y-1.5"
                }`}
              >
                <textarea
                  ref={noteInputRef}
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  maxLength={CUSTOMER_NOTE_MAX}
                  placeholder="Nhập ghi chú cho SIM này..."
                  rows={3}
                  tabIndex={isEditingNote ? 0 : -1}
                  className="w-full text-[14px] leading-[1.45] bg-surface-soft border border-hairline rounded-[12px] p-3 resize-none focus:outline-none focus:border-brand focus:bg-surface"
                  disabled={savingNote}
                />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[11px] text-muted">
                    {tempNote.length}/{CUSTOMER_NOTE_MAX}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      tabIndex={isEditingNote ? 0 : -1}
                      onClick={cancelEditNote}
                      disabled={savingNote}
                      className="h-8 px-3 rounded-[10px] text-[13px] font-semibold text-muted active:bg-surface-subtle"
                    >
                      Huỷ
                    </button>
                    <button
                      type="button"
                      tabIndex={isEditingNote ? 0 : -1}
                      onClick={saveNote}
                      disabled={savingNote}
                      className="h-8 px-3.5 rounded-[10px] bg-brand text-white text-[13px] font-semibold flex items-center gap-1 disabled:opacity-50"
                    >
                      {savingNote ? (
                        <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <TickCircle size={14} variant="Bold" />
                      )}
                      Lưu
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mã QR của SIM */}
        {imei.linked_at && ["pending_activation", "activated", "locked"].includes(imei.status) && (
          <SimQrCard key={imei.id} imeiNumber={imei.imei_number} />
        )}

        {needsAction && !targetPackage && (
          <div className="rounded-[16px] bg-surface border border-hairline-soft p-4 text-[13px] leading-[1.45] text-muted shadow-card">
            SIM chưa có gói cước khả dụng để tự kích hoạt hoặc gia hạn. Vui lòng liên hệ hỗ trợ bên dưới.
          </div>
        )}

        {/* Hỗ trợ */}
        <button
          type="button"
          onClick={openSupportChat}
          className="w-full bg-surface rounded-[16px] border border-hairline-soft px-4 py-3.5 shadow-card flex items-center justify-between active:bg-surface-soft transition-colors"
        >
          <span className="flex items-center gap-2.5 text-[14px] font-bold text-ink">
            <span className="w-8 h-8 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center">
              <Headphone size={16} variant="Linear" />
            </span>
            Liên hệ hỗ trợ
          </span>
          <ArrowRight2 size={16} variant="Linear" className="text-muted" />
        </button>

        {imei.status === "recalled" && (
          <Button
            fullWidth
            variant="ghost"
            onClick={() => navigate("/", { replace: true })}
          >
            Về trang chủ
          </Button>
        )}
      </div>

      {/* Sticky CTA */}
      {canCheckout && (
        <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] z-30">
          <Button fullWidth onClick={goCheckout}>
            {ctaLabel}
          </Button>
        </div>
      )}
    </Page>
  );
}
