import { ArrowRight2, CloseSquare, Edit2, Simcard1, TickSquare } from "iconsax-react";
import { useAtom, useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import StatusBadge, { type BadgeTone } from "@/components/imei/status-badge";
import Button from "@/components/ui/button";
import { updateCustomerNote } from "@/data/supabase";
import { daysUntil, displayImei, formatExpiry } from "@/lib/format";
import { resolveTargetPackage } from "@/lib/imei-package";
import { myImeisAtom, packagesAtom } from "@/state/atoms";
import type { IMEI } from "@/types";

interface Props {
  imei: IMEI;
}

function getStatusMeta(imei: IMEI): { label?: string; tone?: BadgeTone; isUrgent: boolean } {
  if (imei.status === "pending_activation") {
    return { label: "Chờ kích hoạt", tone: "info", isUrgent: true };
  }
  if (imei.status === "activated") {
    const d = daysUntil(imei.expiry_date);
    if (d <= 0) return { label: "Hết hạn hôm nay", tone: "danger", isUrgent: true };
    if (d <= 7) return { label: `Còn ${d} ngày`, tone: "warning", isUrgent: true };
    if (d <= 30) return { label: `Còn ${d} ngày`, tone: "warning", isUrgent: false };
    return { label: `Còn ${d} ngày`, tone: "success", isUrgent: false };
  }
  if (imei.status === "locked") {
    const d = -daysUntil(imei.expiry_date);
    return {
      label: d > 0 ? `Quá hạn ${d} ngày` : "Hết hạn",
      tone: "danger",
      isUrgent: true,
    };
  }
  return { isUrgent: false };
}

export default function ImeiCard({ imei }: Props) {
  const navigate = useNavigate();
  const [myImeis, setMyImeis] = useAtom(myImeisAtom);
  const allPackages = useAtomValue(packagesAtom);
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(imei.customer_note ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const noteInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editingNote) return;
    const timer = setTimeout(() => {
      noteInputRef.current?.focus({ preventScroll: true });
    }, 120);
    return () => clearTimeout(timer);
  }, [editingNote]);

  const visibleImei = displayImei(imei.imei_number);
  const statusMeta = getStatusMeta(imei);
  const showExpiry =
    Boolean(imei.expiry_date) &&
    (imei.status === "activated" ||
      imei.status === "locked" ||
      imei.status === "pending_activation");

  const remaining = daysUntil(imei.expiry_date);
  const targetPackage = resolveTargetPackage(imei, allPackages, { isProxy: false });
  const showQuickCheckout =
    Boolean(targetPackage) &&
    (imei.status === "pending_activation" ||
      imei.status === "locked" ||
      (imei.status === "activated" && remaining <= 30));

  const title = imei.active_package_name || imei.product_name || "SIM 4G";

  const saveNote = async () => {
    if (savingNote) return;
    const previous = imei.customer_note;
    const next = draftNote.trim() || undefined;
    setSavingNote(true);
    setNoteError(null);
    setMyImeis(
      myImeis.map((item) => (item.id === imei.id ? { ...item, customer_note: next } : item)),
    );
    try {
      await updateCustomerNote(imei.id, next ?? null);
      setEditingNote(false);
    } catch {
      setMyImeis(
        myImeis.map((item) => (item.id === imei.id ? { ...item, customer_note: previous } : item)),
      );
      setNoteError("Không thể lưu ghi chú. Vui lòng thử lại.");
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="w-full bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
      {/* Top row: Icon + tên gói/SIM + IMEI + Badge */}
      <button
        type="button"
        onClick={() => navigate(`/my-imei/${imei.id}`)}
        className="w-full text-left flex items-center gap-3 active:opacity-80 active:scale-[0.99] transition-all duration-150"
      >
        <div
          className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${
            statusMeta.isUrgent
              ? "bg-warning-bg text-accent"
              : "bg-brand-soft text-brand"
          }`}
        >
          <Simcard1 size={20} variant="Linear" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[15px] leading-[1.3] font-bold text-ink truncate">
            {title}
          </div>
          <div className="text-[12px] leading-[1.35] text-muted font-mono tabular-nums truncate mt-0.5">
            IMEI · {visibleImei}
          </div>
        </div>
        <StatusBadge status={imei.status} label={statusMeta.label} tone={statusMeta.tone} />
      </button>

      {/* Middle row: Hạn sử dụng + CTA nhanh hoặc mũi tên */}
      <div className="mt-3 pt-3 border-t border-hairline-soft flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(`/my-imei/${imei.id}`)}
          className="text-left min-w-0 flex-1"
        >
          <div className="text-[11px] font-medium text-muted">Hạn sử dụng</div>
          <div className="text-[15px] leading-[1.3] font-bold text-ink tabular-nums mt-0.5 truncate">
            {showExpiry ? formatExpiry(imei.expiry_date) : "Chưa kích hoạt"}
          </div>
        </button>

        {showQuickCheckout ? (
          <Button
            size="sm"
            onClick={() => navigate(`/my-imei/${imei.id}/checkout`)}
            className="shrink-0"
          >
            {imei.status === "pending_activation"
              ? targetPackage?.mode === "free"
                ? "Kích hoạt"
                : "Kích hoạt ngay"
              : "Gia hạn ngay"}
          </Button>
        ) : (
          <button
            type="button"
            aria-label={`Xem chi tiết SIM ${visibleImei}`}
            onClick={() => navigate(`/my-imei/${imei.id}`)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted active:bg-surface-subtle shrink-0"
          >
            <ArrowRight2 size={16} variant="Linear" />
          </button>
        )}
      </div>

      {/* Bottom row: Ghi chú (Accordion đóng/mở mượt) */}
      <div className="mt-3 pt-2.5 border-t border-hairline-soft">
        <div
          aria-hidden={editingNote}
          className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            editingNote ? "grid-rows-[0fr] opacity-0 pointer-events-none" : "grid-rows-[1fr] opacity-100"
          }`}
        >
          <div className="overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[12px] leading-[1.35] truncate ${
                  imei.customer_note ? "text-body" : "text-muted-soft"
                }`}
              >
                {imei.customer_note ? `Ghi chú: ${imei.customer_note}` : "Chưa có ghi chú"}
              </span>
              <button
                type="button"
                tabIndex={editingNote ? -1 : 0}
                aria-label={`${imei.customer_note ? "Sửa" : "Thêm"} ghi chú cho IMEI ${visibleImei}`}
                onClick={() => {
                  setDraftNote(imei.customer_note ?? "");
                  setNoteError(null);
                  setEditingNote(true);
                }}
                className="shrink-0 h-7 px-2.5 rounded-[10px] bg-brand-soft text-brand text-[12px] font-semibold inline-flex items-center gap-1 active:opacity-80"
              >
                <Edit2 size={12} variant="Linear" />
                {imei.customer_note ? "Sửa" : "Thêm"}
              </button>
            </div>
          </div>
        </div>

        <div
          aria-hidden={!editingNote}
          className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            editingNote ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`pt-0.5 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                editingNote ? "translate-y-0" : "-translate-y-1.5"
              }`}
            >
              <textarea
                ref={noteInputRef}
                value={draftNote}
                onChange={(event) => setDraftNote(event.target.value)}
                maxLength={500}
                rows={2}
                tabIndex={editingNote ? 0 : -1}
                aria-label={`Ghi chú cho IMEI ${visibleImei}`}
                placeholder="Nhập ghi chú của bạn..."
                className="w-full resize-none rounded-[12px] border border-hairline bg-surface-soft p-2.5 text-[13px] text-ink outline-none focus:border-brand focus:bg-surface"
              />
              {noteError && <p className="mt-1 text-[12px] text-danger">{noteError}</p>}
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  tabIndex={editingNote ? 0 : -1}
                  aria-label="Hủy sửa ghi chú"
                  onClick={() => {
                    setDraftNote(imei.customer_note ?? "");
                    setNoteError(null);
                    setEditingNote(false);
                  }}
                  className="h-8 px-3 rounded-[10px] text-muted text-[12px] font-semibold flex items-center gap-1 active:bg-surface-subtle"
                >
                  <CloseSquare size={15} variant="Linear" />
                  Hủy
                </button>
                <button
                  type="button"
                  tabIndex={editingNote ? 0 : -1}
                  aria-label="Lưu ghi chú"
                  disabled={savingNote}
                  onClick={saveNote}
                  className="h-8 px-3.5 rounded-[10px] bg-brand text-white text-[12px] font-semibold flex items-center gap-1 disabled:opacity-60"
                >
                  <TickSquare size={15} variant="Bold" />
                  {savingNote ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
