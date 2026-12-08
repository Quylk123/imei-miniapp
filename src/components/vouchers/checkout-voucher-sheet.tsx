import { CloseCircle, InfoCircle, SearchNormal1, TickCircle, Ticket } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

import Sheet from "@/components/ui/sheet";
import {
  VoucherTicketShell,
  formatTicketValidity,
} from "@/components/vouchers/voucher-card";
import { claimVoucherByCode } from "@/data/supabase";
import { formatVND } from "@/lib/format";
import {
  evaluateVoucherForCart,
  normalizeVoucherCode,
} from "@/lib/voucher";
import {
  customerDataLoadingAtom,
  myVouchersAtom,
  refreshCustomerDataAtom,
} from "@/state/atoms";
import type { CartItem, VoucherEvaluation, WalletVoucher } from "@/types";

export interface CheckoutVoucherSheetProps {
  open: boolean;
  onClose: () => void;
  vouchers: WalletVoucher[];
  cart: CartItem[];
  selectedVoucherId: string | null;
  onSelectVoucher: (voucherId: string | null) => void;
  onVoucherClaimed?: (voucher: WalletVoucher) => void;
}

interface ClaimNotice {
  tone: "error" | "warning";
  text: string;
}

function upsertWalletVoucher(
  prev: WalletVoucher[],
  voucher: WalletVoucher,
): WalletVoucher[] {
  const exists = prev.some(
    (v) => v.voucher_id === voucher.voucher_id || v.id === voucher.id,
  );
  return exists
    ? prev.map((v) =>
        v.voucher_id === voucher.voucher_id || v.id === voucher.id ? voucher : v,
      )
    : [voucher, ...prev];
}

export default function CheckoutVoucherSheet({
  open,
  onClose,
  vouchers,
  cart,
  selectedVoucherId,
  onSelectVoucher,
  onVoucherClaimed,
}: CheckoutVoucherSheetProps) {
  const setVouchers = useSetAtom(myVouchersAtom);
  const loading = useAtomValue(customerDataLoadingAtom);
  const refresh = useSetAtom(refreshCustomerDataAtom);

  const [codeInput, setCodeInput] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimNotice, setClaimNotice] = useState<ClaimNotice | null>(null);

  const needsPostClaimSyncRef = useRef(false);
  const claimedHoldRef = useRef<WalletVoucher | null>(null);
  const loadingRef = useRef(loading);
  loadingRef.current = loading;

  useEffect(() => {
    if (open) {
      setClaimNotice(null);
    }
  }, [open]);

  // Nếu có refresh() trước khi claim vừa xong, giữ bản vừa claim rồi đồng bộ lại sau khi hết loading
  useEffect(() => {
    if (loading || !needsPostClaimSyncRef.current) return;
    needsPostClaimSyncRef.current = false;
    const held = claimedHoldRef.current;
    claimedHoldRef.current = null;
    if (held) {
      setVouchers((prev) => upsertWalletVoucher(prev, held));
    }
    void refresh();
  }, [loading, refresh, setVouchers]);

  const { eligibleItems, ineligibleItems } = useMemo(() => {
    const now = new Date();
    const eligible: { voucher: WalletVoucher; evaluation: VoucherEvaluation }[] = [];
    const ineligible: { voucher: WalletVoucher; evaluation: VoucherEvaluation }[] = [];

    for (const voucher of vouchers) {
      if (voucher.status === "used") continue;
      const evaluation = evaluateVoucherForCart(voucher, cart, now);
      if (evaluation.eligible) {
        eligible.push({ voucher, evaluation });
      } else {
        ineligible.push({ voucher, evaluation });
      }
    }

    eligible.sort((a, b) => {
      if (b.evaluation.discountAmount !== a.evaluation.discountAmount) {
        return b.evaluation.discountAmount - a.evaluation.discountAmount;
      }
      const aExp = a.voucher.expires_at ? new Date(a.voucher.expires_at).getTime() : Infinity;
      const bExp = b.voucher.expires_at ? new Date(b.voucher.expires_at).getTime() : Infinity;
      return aExp - bExp;
    });

    const tagOrder: Record<string, number> = {
      ineligible: 0,
      upcoming: 1,
      reserved: 2,
      exhausted: 3,
      expired: 4,
    };
    ineligible.sort(
      (a, b) =>
        (tagOrder[a.evaluation.statusTag] ?? 9) -
        (tagOrder[b.evaluation.statusTag] ?? 9),
    );

    return { eligibleItems: eligible, ineligibleItems: ineligible };
  }, [vouchers, cart]);

  const handleClaim = async (e: FormEvent) => {
    e.preventDefault();
    if (claiming) return;

    const normalized = normalizeVoucherCode(codeInput);
    if (!normalized) {
      setClaimNotice({ tone: "error", text: "Vui lòng nhập mã voucher." });
      return;
    }

    setClaiming(true);
    setClaimNotice(null);
    try {
      const res = await claimVoucherByCode(normalized);
      setVouchers((prev) => upsertWalletVoucher(prev, res.voucher));
      if (loadingRef.current) {
        claimedHoldRef.current = res.voucher;
        needsPostClaimSyncRef.current = true;
      } else {
        claimedHoldRef.current = null;
        needsPostClaimSyncRef.current = false;
        void refresh();
      }

      setCodeInput("");
      onVoucherClaimed?.(res.voucher);

      const evalResult = evaluateVoucherForCart(res.voucher, cart);
      if (evalResult.eligible) {
        onSelectVoucher(res.voucher.voucher_id);
        onClose();
      } else {
        setClaimNotice({
          tone: "warning",
          text: evalResult.reason
            ? `Đã lưu mã ${res.voucher.code} vào ví, nhưng chưa thể áp dụng: ${evalResult.reason}.`
            : `Đã lưu mã ${res.voucher.code} vào ví, nhưng chưa đủ điều kiện áp dụng cho đơn này.`,
        });
      }
    } catch (err: any) {
      setClaimNotice({
        tone: "error",
        text: err?.message || "Không thể áp dụng mã voucher. Vui lòng thử lại.",
      });
    } finally {
      setClaiming(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Chọn voucher ưu đãi">
      {/* Nhập mã nhanh */}
      <div className="px-base pb-md border-b border-hairline-soft space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-[9px] bg-[#FFF4E0] text-[#D9820B] flex items-center justify-center shrink-0">
            <Ticket size={16} variant="Bold" />
          </span>
          <span className="text-[14px] font-bold text-ink">Nhập mã voucher</span>
        </div>

        <form onSubmit={handleClaim} className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <SearchNormal1
              size={17}
              variant="Linear"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-soft"
            />
            <input
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                if (claimNotice) setClaimNotice(null);
              }}
              placeholder="Nhập mã ưu đãi của bạn"
              aria-label="Nhập mã voucher"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              disabled={claiming}
              className="w-full h-10 pl-9 pr-3 rounded-[12px] bg-surface-soft border border-hairline-soft text-[14px] font-semibold text-ink placeholder:font-normal placeholder:text-muted-soft focus:outline-none focus:border-brand transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={claiming || !codeInput.trim()}
            className={`h-10 px-4 rounded-[12px] text-[13px] font-bold text-white transition-colors shrink-0 ${
              claiming || !codeInput.trim()
                ? "bg-[#8BB8FA]"
                : "bg-brand active:opacity-85"
            }`}
          >
            {claiming ? "Đang áp..." : "Áp dụng"}
          </button>
        </form>

        {claimNotice && (
          <div
            role="alert"
            className={`rounded-[12px] px-3 py-2.5 flex items-start justify-between gap-2 border ${
              claimNotice.tone === "warning"
                ? "bg-warning-bg border-warning-text/20 text-warning-text"
                : "bg-danger-bg border-danger-text/20 text-danger-text"
            }`}
          >
            <span className="text-[12px] font-medium leading-[1.45]">
              {claimNotice.text}
            </span>
            <button
              type="button"
              onClick={() => setClaimNotice(null)}
              aria-label="Đóng thông báo"
              className="shrink-0 opacity-80 active:opacity-60"
            >
              <CloseCircle size={16} variant="Linear" />
            </button>
          </div>
        )}
      </div>

      {/* Danh sách voucher */}
      <div className="max-h-[58vh] overflow-y-auto overscroll-contain px-base pt-md pb-sm space-y-5">
        {/* Voucher khả dụng */}
        <section className="space-y-2.5">
          <h3 className="text-[12px] font-bold text-ink uppercase tracking-wide">
            Voucher khả dụng ({eligibleItems.length})
          </h3>

          {eligibleItems.length === 0 ? (
            <div className="rounded-[14px] bg-surface-soft border border-hairline-soft px-3.5 py-3 text-[13px] text-muted">
              Chưa có voucher nào phù hợp với giỏ hàng hiện tại.
            </div>
          ) : (
            <div className="space-y-3">
              {eligibleItems.map(({ voucher, evaluation }) => {
                const isSelected = selectedVoucherId === voucher.voucher_id;
                const scopeText =
                  voucher.description ||
                  (voucher.scope === "product"
                    ? `Áp dụng: ${voucher.product_name ?? "Sản phẩm chỉ định"}`
                    : "Áp dụng toàn cửa hàng");
                const validity = formatTicketValidity(voucher);

                return (
                  <button
                    key={voucher.id}
                    type="button"
                    onClick={() => {
                      onSelectVoucher(voucher.voucher_id);
                      onClose();
                    }}
                    className="w-full text-left block active:opacity-90 transition-opacity"
                  >
                    <VoucherTicketShell
                      voucher={voucher}
                      compact
                      notchBgClass="bg-surface"
                      className={
                        isSelected
                          ? "!border-brand ring-2 ring-brand/15"
                          : ""
                      }
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[14px] leading-[1.3] font-bold text-ink line-clamp-1 flex-1 min-w-0">
                            {voucher.name}
                          </div>
                          {isSelected ? (
                            <TickCircle size={19} variant="Bold" className="text-brand shrink-0" />
                          ) : (
                            <span className="w-[19px] h-[19px] rounded-full border-2 border-hairline shrink-0" />
                          )}
                        </div>
                        <p className="text-[12px] text-muted mt-1 line-clamp-1 leading-[1.35]">
                          {scopeText}
                        </p>
                        <div className="text-[11px] text-muted-soft mt-0.5 tabular-nums">
                          Mã: <span className="font-mono font-semibold text-ink">{voucher.code}</span> · Tối thiểu {formatVND(voucher.min_order_amount)}
                        </div>
                      </div>

                      <div className="flex items-end justify-between gap-2 pt-1">
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold tracking-wider text-muted-soft uppercase">
                            {validity.heading}
                          </div>
                          <div className="text-[11px] font-medium text-muted tabular-nums truncate">
                            {validity.value}
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-success-bg text-success-text text-[12px] font-bold tabular-nums shrink-0">
                          -{formatVND(evaluation.discountAmount)}
                        </span>
                      </div>
                    </VoucherTicketShell>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tùy chọn không áp dụng voucher */}
          <button
            type="button"
            onClick={() => {
              onSelectVoucher(null);
              onClose();
            }}
            className={`w-full text-left rounded-[14px] border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
              selectedVoucherId === null
                ? "border-brand bg-brand-soft/35"
                : "border-hairline-soft bg-surface active:bg-surface-soft"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-ink">
                Không áp dụng voucher
              </div>
              <div className="text-[12px] text-muted mt-0.5">
                Thanh toán theo giá gốc
              </div>
            </div>
            {selectedVoucherId === null ? (
              <TickCircle size={20} variant="Bold" className="text-brand shrink-0" />
            ) : (
              <span className="w-5 h-5 rounded-full border-2 border-hairline shrink-0" />
            )}
          </button>
        </section>

        {/* Chưa đủ điều kiện */}
        {ineligibleItems.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-[12px] font-bold text-muted uppercase tracking-wide">
              Chưa đủ điều kiện ({ineligibleItems.length})
            </h3>
            <div className="space-y-2.5">
              {ineligibleItems.map(({ voucher, evaluation }) => {
                const isNeutralStatus =
                  evaluation.statusTag === "expired" ||
                  evaluation.statusTag === "exhausted";
                return (
                  <VoucherTicketShell
                    key={voucher.id}
                    voucher={voucher}
                    muted
                    compact
                    notchBgClass="bg-surface"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[14px] leading-[1.3] font-bold text-ink line-clamp-1 flex-1 min-w-0">
                          {voucher.name}
                        </div>
                        <span className="px-2 py-0.5 rounded-[7px] bg-surface-subtle font-mono text-[10px] font-bold text-ink shrink-0">
                          {voucher.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-soft mt-0.5 tabular-nums">
                        Đơn tối thiểu: {formatVND(voucher.min_order_amount)}
                      </div>
                    </div>

                    {evaluation.reason && (
                      <div
                        className={`flex items-start gap-1.5 text-[12px] font-medium leading-[1.4] pt-1 ${
                          isNeutralStatus ? "text-muted" : "text-warning-text"
                        }`}
                      >
                        <InfoCircle size={14} variant="Linear" className="shrink-0 mt-0.5" />
                        <span>{evaluation.reason}</span>
                      </div>
                    )}
                  </VoucherTicketShell>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </Sheet>
  );
}
