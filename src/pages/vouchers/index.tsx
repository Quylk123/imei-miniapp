import { CloseCircle, ScanBarcode, SearchNormal1, Ticket, TicketDiscount } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { scanQRCode } from "zmp-sdk/apis";

import EmptyState from "@/components/common/empty-state";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import VoucherCard, { getVoucherDisplayState } from "@/components/vouchers/voucher-card";
import VoucherClaimedModal from "@/components/vouchers/voucher-claimed-modal";
import VoucherFollowOAModal from "@/components/vouchers/voucher-follow-oa-modal";
import { claimVoucherByCode } from "@/data/supabase";
import { checkFollowedOA } from "@/lib/support";
import {
  clearPendingVoucherCode,
  extractVoucherCodeFromQR,
  getPendingVoucherCode,
  normalizeVoucherCode,
  setPendingVoucherCode,
} from "@/lib/voucher";
import {
  authPendingAtom,
  customerAtom,
  customerDataLoadingAtom,
  myVouchersAtom,
  myVouchersErrorAtom,
  refreshCustomerDataAtom,
} from "@/state/atoms";
import type { WalletVoucher } from "@/types";

type VoucherTab = "available" | "history";

const tabs: { id: VoucherTab; label: string }[] = [
  { id: "available", label: "Khả dụng" },
  { id: "history", label: "Đã dùng / Hết hạn" },
];

function upsertWalletVoucher(
  prev: WalletVoucher[],
  voucher: WalletVoucher,
): WalletVoucher[] {
  const exists = prev.some((v) => v.id === voucher.id);
  return exists
    ? prev.map((v) => (v.id === voucher.id ? voucher : v))
    : [voucher, ...prev];
}

function VoucherCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full bg-surface rounded-[18px] border border-hairline-soft shadow-card flex overflow-hidden"
    >
      <div className="w-[112px] shrink-0 p-3 flex flex-col items-center justify-center gap-2 bg-brand-soft/45 border-r-2 border-dashed border-hairline-soft">
        <div className="w-11 h-11 rounded-full vt88-shimmer" />
        <div className="h-4 w-16 rounded-[6px] vt88-shimmer" />
        <div className="h-3 w-14 rounded-[6px] vt88-shimmer" />
      </div>
      <div className="flex-1 min-w-0 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-32 rounded-[6px] vt88-shimmer" />
          <div className="h-5 w-16 rounded-[8px] vt88-shimmer" />
        </div>
        <div className="h-3.5 w-44 rounded-[6px] vt88-shimmer" />
        <div className="h-3 w-28 rounded-[6px] vt88-shimmer" />
        <div className="pt-1.5 flex items-end justify-between gap-2">
          <div className="h-5 w-24 rounded-[6px] vt88-shimmer" />
          <div className="h-8 w-24 rounded-full vt88-shimmer" />
        </div>
      </div>
    </div>
  );
}

export default function VouchersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const customer = useAtomValue(customerAtom);
  const authPending = useAtomValue(authPendingAtom);
  const vouchers = useAtomValue(myVouchersAtom);
  const setVouchers = useSetAtom(myVouchersAtom);
  const vouchersError = useAtomValue(myVouchersErrorAtom);
  const loading = useAtomValue(customerDataLoadingAtom);
  const refresh = useSetAtom(refreshCustomerDataAtom);

  const [tab, setTab] = useState<VoucherTab>("available");
  const [codeInput, setCodeInput] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [checkingFollowOA, setCheckingFollowOA] = useState(false);
  const [followOACode, setFollowOACode] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimedModal, setClaimedModal] = useState<{
    voucher: WalletVoucher;
    alreadyClaimed: boolean;
  } | null>(null);

  // Ngăn double-claim cùng 1 mã và tránh race giữa cleanup ?claim=, refresh() và claimVoucherByCode()
  const autoClaimedRef = useRef<string | null>(null);
  const didInitialRefreshRef = useRef(false);
  const needsPostClaimSyncRef = useRef(false);
  const claimedHoldRef = useRef<WalletVoucher | null>(null);
  const loadingRef = useRef(loading);
  loadingRef.current = loading;
  const unmountedRef = useRef(false);
  const qrClaimSeqRef = useRef(0);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  const rawClaimParam = searchParams.get("claim");

  const handleUseVoucher = useCallback(
    (voucher: WalletVoucher) => {
      setClaimedModal(null);
      if (voucher.scope === "product" && voucher.product_id) {
        navigate(`/products/${voucher.product_id}`);
        return;
      }
      navigate("/");
    },
    [navigate],
  );

  const claimAndOpenModal = useCallback(
    async (rawCode: string, clearInputOnSuccess = false) => {
      const normalized = normalizeVoucherCode(rawCode);
      if (!normalized) {
        setClaimError("Vui lòng nhập mã voucher.");
        return;
      }

      setClaiming(true);
      setClaimError(null);
      try {
        const result = await claimVoucherByCode(normalized);
        setVouchers((prev) => upsertWalletVoucher(prev, result.voucher));
        if (loadingRef.current) {
          // Đang có refresh() chạy từ trước khi claim -> đợi xong mới đồng bộ lại để không bị ghi đè dữ liệu cũ
          claimedHoldRef.current = result.voucher;
          needsPostClaimSyncRef.current = true;
        } else {
          claimedHoldRef.current = null;
          needsPostClaimSyncRef.current = false;
          void refresh();
        }
        if (clearInputOnSuccess) setCodeInput("");
        setTab("available");
        setClaimedModal({
          voucher: result.voucher,
          alreadyClaimed: result.already_claimed,
        });
      } catch (err: any) {
        setClaimError(err?.message || "Không thể lưu voucher. Vui lòng thử lại.");
        if (!loadingRef.current) {
          void refresh();
        }
      } finally {
        setClaiming(false);
        if (!getPendingVoucherCode()) {
          autoClaimedRef.current = null;
        }
      }
    },
    [refresh, setVouchers],
  );

  const startQrClaimWithOAGate = useCallback(
    async (rawCode: string) => {
      const code = normalizeVoucherCode(rawCode);
      if (!code) return;

      const seq = ++qrClaimSeqRef.current;
      setCheckingFollowOA(true);
      setClaimError(null);
      try {
        const followed = await checkFollowedOA();
        if (unmountedRef.current || qrClaimSeqRef.current !== seq) return;
        setCheckingFollowOA(false);

        if (followed) {
          clearPendingVoucherCode();
          await claimAndOpenModal(code);
        } else {
          setPendingVoucherCode(code);
          setFollowOACode(code);
          if (!loadingRef.current) {
            void refresh();
          }
        }
      } catch {
        if (!unmountedRef.current && qrClaimSeqRef.current === seq) {
          setCheckingFollowOA(false);
          setPendingVoucherCode(code);
          setFollowOACode(code);
        }
      }
    },
    [claimAndOpenModal, refresh],
  );

  const handleFollowOAComplete = useCallback(
    (code: string) => {
      setFollowOACode(null);
      clearPendingVoucherCode();
      void claimAndOpenModal(code);
    },
    [claimAndOpenModal],
  );

  const handleFollowOADismiss = useCallback(() => {
    setFollowOACode(null);
    clearPendingVoucherCode();
    autoClaimedRef.current = null;
  }, []);

  // Nếu có refresh trước claim vừa hoàn tất, giữ voucher vừa nhận và đồng bộ lại sau khi hết loading
  useEffect(() => {
    if (loading || !customer || !needsPostClaimSyncRef.current) return;
    needsPostClaimSyncRef.current = false;
    const held = claimedHoldRef.current;
    claimedHoldRef.current = null;
    if (held) {
      setVouchers((prev) => upsertWalletVoucher(prev, held));
    }
    void refresh();
  }, [customer, loading, refresh, setVouchers]);

  // Luồng auto-claim từ deep link / QR / sau khi quay lại từ /auth
  useEffect(() => {
    if (authPending) return;

    const queryCode = rawClaimParam ? normalizeVoucherCode(rawClaimParam) : "";
    const pendingCode = queryCode || getPendingVoucherCode() || "";

    if (!customer) {
      didInitialRefreshRef.current = false;
      if (pendingCode) {
        setPendingVoucherCode(pendingCode);
        navigate("/auth", {
          replace: true,
          state: {
            redirectTo: `/vouchers?claim=${encodeURIComponent(pendingCode)}`,
            reason:
              "Liên kết thành viên và quan tâm Zalo OA để nhận voucher vào ví của bạn.",
          },
        });
      } else {
        navigate("/auth", {
          replace: true,
          state: {
            redirectTo: "/vouchers",
            reason: "Đăng nhập để xem và lưu mã vào ví voucher của bạn.",
          },
        });
      }
      return;
    }

    if (pendingCode) {
      if (autoClaimedRef.current === pendingCode) return;
      autoClaimedRef.current = pendingCode;
      didInitialRefreshRef.current = true;
      setPendingVoucherCode(pendingCode);
      if (rawClaimParam !== null) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete("claim");
            return next;
          },
          { replace: true },
        );
      }
      void startQrClaimWithOAGate(pendingCode);
      return;
    }

    autoClaimedRef.current = null;
    if (!didInitialRefreshRef.current) {
      didInitialRefreshRef.current = true;
      void refresh();
    }
  }, [
    authPending,
    customer,
    navigate,
    rawClaimParam,
    refresh,
    setSearchParams,
    startQrClaimWithOAGate,
  ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (claiming || checkingFollowOA || !codeInput.trim()) return;
    void claimAndOpenModal(codeInput, true);
  };

  const handleScanQR = async () => {
    if (claiming || scanning || checkingFollowOA) return;
    setScanning(true);
    setClaimError(null);
    try {
      const { content } = await scanQRCode({});
      if (!content) {
        setClaimError("Không đọc được nội dung QR. Vui lòng thử lại.");
        return;
      }
      const parsed = extractVoucherCodeFromQR(content, { allowPlainCode: true });
      if (!parsed) {
        setClaimError("Mã QR không chứa mã voucher hợp lệ.");
        return;
      }
      setScanning(false);
      await startQrClaimWithOAGate(parsed);
    } catch (err: any) {
      if (err?.code === -201 || err?.message?.includes("user cancel")) {
        return;
      }
      setClaimError("Không thể mở camera. Vui lòng kiểm tra quyền truy cập.");
    } finally {
      setScanning(false);
    }
  };

  const { availableVouchers, historyVouchers } = useMemo(() => {
    const now = new Date();
    const available: WalletVoucher[] = [];
    const history: WalletVoucher[] = [];
    for (const v of vouchers) {
      if (getVoucherDisplayState(v, now).isAvailableTab) {
        available.push(v);
      } else {
        history.push(v);
      }
    }
    return { availableVouchers: available, historyVouchers: history };
  }, [vouchers]);

  const visible = tab === "available" ? availableVouchers : historyVouchers;

  if (authPending || !customer) {
    return (
      <Page>
        <div role="status" className="space-y-3">
          <span className="sr-only">Đang khôi phục phiên đăng nhập...</span>
          <VoucherCardSkeleton />
          <VoucherCardSkeleton />
        </div>
      </Page>
    );
  }

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4">
        {/* Nhập mã & quét QR */}
        <section className="bg-surface rounded-[20px] border border-hairline-soft p-4 shadow-[0_2px_12px_rgba(16,39,71,0.05)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-[10px] bg-[#FFF4E0] text-[#D9820B] flex items-center justify-center shrink-0">
                <Ticket size={18} variant="Bold" />
              </span>
              <h2 className="text-[15px] font-bold text-ink">Nhập mã voucher</h2>
            </div>

            <button
              type="button"
              onClick={() => void handleScanQR()}
              disabled={claiming || scanning || checkingFollowOA}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand active:opacity-75 disabled:opacity-50"
            >
              <ScanBarcode size={16} variant="Linear" />
              <span>
                {scanning
                  ? "Đang mở..."
                  : checkingFollowOA
                    ? "Đang kiểm tra..."
                    : "Quét QR"}
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <SearchNormal1
                size={18}
                variant="Linear"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-soft"
              />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  if (claimError) setClaimError(null);
                }}
                placeholder="Nhập mã ưu đãi của bạn"
                aria-label="Nhập mã voucher"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                disabled={claiming || checkingFollowOA}
                className="w-full h-11 pl-10 pr-3.5 rounded-[14px] bg-surface-soft border border-hairline-soft text-[14px] font-semibold text-ink placeholder:font-normal placeholder:text-muted-soft focus:outline-none focus:border-brand transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={claiming || checkingFollowOA || !codeInput.trim()}
              className={`h-11 px-5 rounded-[14px] text-[14px] font-bold text-white transition-colors shrink-0 ${
                claiming || checkingFollowOA || !codeInput.trim()
                  ? "bg-[#8BB8FA]"
                  : "bg-brand active:opacity-85"
              }`}
            >
              {claiming ? "Đang áp..." : "Áp dụng"}
            </button>
          </form>

          {claimError && (
            <div
              role="alert"
              className="rounded-[12px] bg-danger-bg border border-danger-text/20 px-3 py-2.5 text-danger-text flex items-start justify-between gap-2"
            >
              <span className="text-[13px] font-medium leading-[1.4]">
                {claimError}
              </span>
              <button
                type="button"
                onClick={() => setClaimError(null)}
                aria-label="Đóng thông báo"
                className="shrink-0 text-danger-text/80 active:opacity-70"
              >
                <CloseCircle size={18} variant="Linear" />
              </button>
            </div>
          )}
        </section>

        {/* Sliding Pill Segmented Control */}
        <div
          role="tablist"
          aria-label="Phân loại voucher"
          className="relative grid grid-cols-2 p-1 rounded-[15px] bg-[#E8EFF8] border border-hairline-soft"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[11px] bg-surface shadow-card transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              tab === "history" ? "translate-x-full" : "translate-x-0"
            }`}
          />
          {tabs.map((item) => {
            const active = tab === item.id;
            const count =
              item.id === "available"
                ? availableVouchers.length
                : historyVouchers.length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`relative z-10 h-10 px-2 rounded-[11px] text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  active ? "text-brand" : "text-muted"
                }`}
              >
                <span>{item.label}</span>
                {count > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[11px] leading-[18px] text-center tabular-nums transition-colors ${
                      active
                        ? "bg-brand-soft text-brand"
                        : "bg-surface/80 text-muted"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {vouchersError && (
          <div
            role="alert"
            className="rounded-[16px] bg-danger-bg border border-danger-text/20 p-4 text-danger-text space-y-2"
          >
            <p className="text-[13px] font-medium">{vouchersError}</p>
            <Button size="sm" onClick={() => void refresh()} disabled={loading}>
              Thử tải lại
            </Button>
          </div>
        )}

        {loading && vouchers.length === 0 && (
          <div role="status" className="space-y-3">
            <span className="sr-only">Đang tải ví voucher...</span>
            <VoucherCardSkeleton />
            <VoucherCardSkeleton />
          </div>
        )}

        {visible.length === 0 ? (
          loading || vouchersError ? null : (
            <EmptyState
              icon={<TicketDiscount size={30} variant="Linear" />}
              title={
                tab === "available"
                  ? "Chưa có voucher khả dụng"
                  : "Chưa có voucher đã dùng"
              }
              description={
                tab === "available"
                  ? "Nhập mã ưu đãi hoặc quét mã QR để lưu voucher vào ví của bạn."
                  : "Các voucher đã sử dụng hoặc hết hạn sẽ hiển thị tại đây."
              }
            />
          )
        ) : (
          <div className="space-y-3">
            {visible.map((v) => (
              <VoucherCard
                key={v.id}
                voucher={v}
                onUseNow={handleUseVoucher}
              />
            ))}
          </div>
        )}
      </div>

      <VoucherFollowOAModal
        open={Boolean(followOACode)}
        code={followOACode}
        onFollowed={handleFollowOAComplete}
        onDismiss={handleFollowOADismiss}
      />

      <VoucherClaimedModal
        open={Boolean(claimedModal)}
        voucher={claimedModal?.voucher ?? null}
        alreadyClaimed={claimedModal?.alreadyClaimed ?? false}
        onClose={() => setClaimedModal(null)}
        onUseNow={handleUseVoucher}
      />
    </Page>
  );
}
