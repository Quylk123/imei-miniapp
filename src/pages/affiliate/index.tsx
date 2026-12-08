import {
  ArrowRight2,
  Call,
  InfoCircle,
  MessageText,
  MoneyRecive,
  Star1,
  User,
  UserOctagon,
} from "iconsax-react";
import { useAtomValue } from "jotai";
import { useEffect, useState } from "react";
import { useNavigate } from "zmp-ui";

import ReferralSteps from "@/components/affiliate/referral-steps";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import Sheet from "@/components/ui/sheet";
import { fetchAffiliateData, fetchCommissions } from "@/data/supabase";
import { formatRelative, formatVND } from "@/lib/format";
import { HOTLINE_HOURS, HOTLINE_NUMBER, dialHotline, openSupportChat } from "@/lib/support";
import { authInitializedAtom, customerAtom } from "@/state/atoms";
import type { AffiliateCommission, AffiliateStats, Referral } from "@/types";

import { ReferralList, type ReferralFilter } from "./referrals";
import ShareInvitation from "./share-invitation";

type View = "overview" | "referrals" | "commissions";
type CommissionFilter = "all" | "pending" | "approved";
type OverviewData = Awaited<ReturnType<typeof fetchAffiliateData>> & {
  commissions: AffiliateCommission[];
};
type LoadResult = { customerId: string; view: View; data: OverviewData | null };

const COMMISSION_FILTERS: { key: CommissionFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Đang chờ" },
  { key: "approved", label: "Đã duyệt" },
];
const COMMISSION_STATUSES = {
  pending: { label: "Đang chờ", style: "bg-warning-bg text-warning-text" },
  approved: { label: "Đã duyệt", style: "bg-success-bg text-success-text" },
  cancelled: { label: "Đã hủy", style: "bg-danger-bg text-danger-text" },
};

const card = "rounded-[18px] border border-hairline-soft bg-surface p-4 shadow-card";

const WITHDRAW_STEPS = [
  {
    title: "Đợi đơn giao thành công",
    desc: "Hoa hồng từ mục Đang chờ tự chuyển sang Đã duyệt và cộng vào Hoa hồng hiện có.",
  },
  {
    title: "Gửi yêu cầu qua Zalo OA",
    desc: "Nhắn Zalo OA kèm SĐT liên kết và thông tin ngân hàng (Ngân hàng, Số tài khoản, Tên chủ tài khoản).",
  },
  {
    title: "Đối soát & chuyển khoản",
    desc: "Viễn Thông 88 kiểm tra, chuyển khoản trực tiếp và cập nhật vào mục Đã chi trả.",
  },
];

function buildWithdrawMessage(balance: number, phone?: string): string {
  const safePhone = phone || "(chưa có)";
  if (balance > 0) {
    return `Mình muốn rút hoa hồng giới thiệu. SĐT: ${safePhone}, số dư có thể nhận: ${formatVND(balance)}.`;
  }
  return `Mình cần hỗ trợ về hoa hồng chương trình giới thiệu. SĐT: ${safePhone}.`;
}

function WithdrawStepsList({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={compact ? "space-y-2.5" : "space-y-3"}>
      {WITHDRAW_STEPS.map((step, idx) => (
        <li key={step.title} className="flex items-start gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
            {idx + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{step.title}</p>
            <p className="mt-0.5 text-xs leading-[1.45] text-muted">{step.desc}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function WithdrawGuideSheet({
  open,
  onClose,
  balance,
  phone,
}: {
  open: boolean;
  onClose: () => void;
  balance: number;
  phone?: string;
}) {
  const hasBalance = balance > 0;
  return (
    <Sheet open={open} onClose={onClose} title="Cách rút hoa hồng">
      <div className="space-y-4 px-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#d5e5f8] bg-canvas p-3.5">
          <div>
            <p className="text-xs font-medium text-muted">Hoa hồng hiện có</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-brand">
              {formatVND(balance)}
            </p>
          </div>
          <span
            className={
              "rounded-full px-2.5 py-1 text-[11px] font-semibold " +
              (hasBalance ? "bg-success-bg text-success-text" : "bg-surface-subtle text-muted")
            }
          >
            {hasBalance ? "Sẵn sàng rút" : "Chưa có số dư"}
          </span>
        </div>

        <WithdrawStepsList />

        <div className="space-y-2 pt-1">
          <Button
            type="button"
            fullWidth
            leftIcon={<MessageText size={18} variant="Linear" aria-hidden="true" />}
            onClick={() => void openSupportChat(buildWithdrawMessage(balance, phone))}
            className="!rounded-xl !bg-[#0754bf] !font-semibold"
          >
            Gửi yêu cầu rút qua Zalo OA
          </Button>
          <button
            type="button"
            onClick={dialHotline}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-3 text-sm font-semibold text-ink active:bg-canvas"
          >
            <Call size={17} variant="Linear" className="text-brand" aria-hidden="true" />
            Gọi Hotline {HOTLINE_NUMBER} ({HOTLINE_HOURS})
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function DashboardCard({
  stats,
  refereesCount,
  ordersCount,
  onOpenWithdrawGuide,
  onOpenReferrals,
  onOpenCommissions,
}: {
  stats: AffiliateStats;
  refereesCount: number;
  ordersCount: number;
  onOpenWithdrawGuide: () => void;
  onOpenReferrals: () => void;
  onOpenCommissions: () => void;
}) {
  const canWithdraw = stats.balance > 0;
  return (
    <div className="relative">
      {/* Nền xanh nối liền mượt với AppHeader variant="brand" (#073775) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-base -inset-x-base h-[178px] bg-gradient-to-b from-brand-strong via-brand-strong to-brand rounded-b-[28px]"
      />
      <section className="relative z-10 rounded-[22px] bg-surface border border-hairline-soft p-4 shadow-float">
        {/* Hàng đầu: Huy hiệu + Hoa hồng hiện có */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft border-2 border-brand/20 ring-4 ring-brand-soft/70 text-brand">
            <Star1 size={26} variant="Bold" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-muted">Hoa hồng hiện có</p>
            <p className="mt-0.5 break-words text-[26px] font-bold leading-[1.15] tracking-[-0.3px] text-ink tabular-nums">
              {formatVND(stats.balance)}
            </p>
          </div>
        </div>

        {/* Dải xanh thương hiệu bên trong thẻ: Đã duyệt / Đã chi trả + nút Rút */}
        <div className="mt-3.5 rounded-[16px] vt88-hero-gradient p-3.5 text-white flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="text-[12px] text-white/90">
              Đã duyệt:{" "}
              <span className="font-bold text-white tabular-nums">
                {formatVND(stats.total_approved)}
              </span>
            </div>
            <div className="text-[12px] text-white/80">
              Đã chi trả:{" "}
              <span className="font-semibold text-white tabular-nums">
                {formatVND(stats.total_withdrawn)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenWithdrawGuide}
            className={
              "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs transition-transform active:scale-[0.97] " +
              (canWithdraw
                ? "bg-white font-bold text-brand shadow-card"
                : "bg-white/15 font-semibold text-white")
            }
          >
            <MoneyRecive size={16} variant={canWithdraw ? "Bold" : "Linear"} aria-hidden="true" />
            {canWithdraw ? "Rút hoa hồng" : "Cách rút"}
          </button>
        </div>

        {/* Hoa hồng đang chờ */}
        <div className="mt-3.5 pt-3.5 border-t border-hairline-soft flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-muted">Hoa hồng đang chờ</p>
            <p className="mt-0.5 text-[18px] font-bold text-accent tabular-nums">
              {formatVND(stats.total_pending)}
            </p>
          </div>
          <div className="flex items-start gap-1.5 max-w-[168px] text-[11px] leading-[1.35] text-muted">
            <InfoCircle size={15} variant="Linear" className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
            <span>Sẽ duyệt khi đơn giao thành công</span>
          </div>
        </div>

        {/* 2 chỉ số thật: Bạn bè vào App & Đơn phát sinh */}
        <div className="mt-3.5 pt-3.5 border-t border-hairline-soft grid grid-cols-2 divide-x divide-hairline-soft">
          <button
            type="button"
            onClick={onOpenReferrals}
            className="pr-3 text-left active:opacity-75 transition-opacity"
          >
            <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted">
              Bạn bè vào App
              <ArrowRight2 size={13} variant="Linear" aria-hidden="true" />
            </span>
            <span className="mt-0.5 block text-[17px] font-bold text-ink tabular-nums">
              {refereesCount} người
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenCommissions}
            className="pl-3.5 text-left active:opacity-75 transition-opacity"
          >
            <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted">
              Đơn phát sinh
              <ArrowRight2 size={13} variant="Linear" aria-hidden="true" />
            </span>
            <span className="mt-0.5 block text-[17px] font-bold text-ink tabular-nums">
              {ordersCount} đơn
            </span>
          </button>
        </div>

        {/* Chân thẻ: Người giới thiệu bạn */}
        <div className="mt-3.5 pt-3 border-t border-hairline-soft flex items-center gap-2.5">
          {stats.referrer?.avatar_url ? (
            <img
              src={stats.referrer.avatar_url}
              alt=""
              className="h-7 w-7 shrink-0 rounded-full object-cover bg-brand-soft"
            />
          ) : (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <UserOctagon size={15} variant="Linear" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 text-[12px] flex items-center gap-1.5 flex-wrap">
            <span className="text-muted">Người giới thiệu bạn:</span>
            <span className="font-semibold text-ink">
              {stats.referrer?.name || "Chưa ghi nhận"}
            </span>
            {stats.referrer?.type === "dealer" && (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                Đại lý
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function FriendPreviewCard({
  referees,
  onOpenAll,
}: {
  referees: Referral[];
  onOpenAll: () => void;
}) {
  const previewRows = referees.slice(0, 5);
  const hasMore = referees.length > 5;

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-[16px] font-bold text-ink">Danh sách người vào App</h2>
        <button
          type="button"
          onClick={onOpenAll}
          className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-brand active:opacity-75"
        >
          Xem thêm
          <ArrowRight2 size={14} variant="Linear" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenAll}
        className={card + " w-full text-left active:bg-surface-soft active:scale-[0.99] transition-all duration-150"}
      >
        {previewRows.length === 0 ? (
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-muted-soft">
              <User size={20} variant="Bold" aria-hidden="true" />
            </span>
            <span className="text-[14px] font-medium text-muted">
              Bạn chưa giới thiệu người vào App
            </span>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-hairline-soft">
              {previewRows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  {r.referee_avatar ? (
                    <img
                      src={r.referee_avatar}
                      alt=""
                      loading="lazy"
                      className="h-9 w-9 shrink-0 rounded-full object-cover bg-brand-soft"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand"
                    >
                      {(r.referee_name ?? "?").trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {r.referee_name ?? "Khách hàng"}
                    </p>
                    <p className="text-[11px] text-muted">{formatRelative(r.created_at)}</p>
                  </div>
                  <span
                    className={
                      "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold " +
                      (r.has_ordered
                        ? "bg-success-bg text-success-text"
                        : "bg-surface-subtle text-muted")
                    }
                  >
                    {r.has_ordered ? "Đã mua" : "Chưa mua"}
                  </span>
                </li>
              ))}
            </ul>
            {hasMore && (
              <div className="mt-3 pt-2.5 border-t border-hairline-soft flex items-center justify-center gap-1 text-[13px] font-semibold text-brand">
                <span>Xem tất cả ({referees.length} người)</span>
                <ArrowRight2 size={14} variant="Linear" aria-hidden="true" />
              </div>
            )}
          </>
        )}
      </button>
    </section>
  );
}

function CommissionHistory({
  items,
  limit,
  onOpenAll,
}: {
  items: AffiliateCommission[];
  limit?: number;
  onOpenAll?: () => void;
}) {
  const [filter, setFilter] = useState<CommissionFilter>("all");
  const rows = items.filter((item) => filter === "all" || item.status === filter);
  const isCompact = typeof limit === "number";
  const visibleRows = isCompact ? rows.slice(0, limit) : rows;
  const hasMore = isCompact && rows.length > limit;

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const approvedCount = items.filter((i) => i.status === "approved").length;

  return (
    <section id="commission-history" className="space-y-2.5">
      {isCompact && (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[16px] font-bold text-ink">Lịch sử ghi nhận</h2>
          {onOpenAll && (
            <button
              type="button"
              onClick={onOpenAll}
              className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-brand active:opacity-75"
            >
              Xem thêm
              <ArrowRight2 size={14} variant="Linear" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className={card}>
        <div role="group" aria-label="Lọc lịch sử ghi nhận" className="flex flex-wrap gap-2">
          {COMMISSION_FILTERS.map(({ key, label }) => {
            const count =
              key === "all" ? items.length : key === "pending" ? pendingCount : approvedCount;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={
                  "min-h-9 rounded-full px-3.5 text-xs font-semibold border transition-colors " +
                  (filter === key
                    ? "bg-brand-soft border-brand text-brand"
                    : "bg-canvas border-hairline-soft text-muted")
                }
              >
                {label} {!isCompact && `(${count})`}
              </button>
            );
          })}
        </div>

        {visibleRows.length === 0 ? (
          <p className="mt-3 rounded-xl bg-canvas p-4 text-center text-sm text-muted">
            {filter === "all"
              ? "Chưa có khoản ghi nhận nào."
              : "Không có khoản ghi nhận ở trạng thái này."}
          </p>
        ) : (
          <>
            <ul className="mt-2 divide-y divide-hairline-soft">
              {visibleRows.map((item) => {
                const status = COMMISSION_STATUSES[item.status];
                return (
                  <li key={item.id} className="flex items-start gap-2.5 py-3">
                    {item.product_thumbnail && (
                      <img
                        src={item.product_thumbnail}
                        alt=""
                        loading="lazy"
                        className="h-10 w-10 shrink-0 rounded-lg bg-canvas object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-ink">
                        {item.product_name}
                      </p>
                      <p className="mt-1 break-words text-xs text-muted">
                        Người mua: {item.referee_name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Đơn #{item.order_id} · {item.commission_rate}% trên{" "}
                        {formatVND(item.item_subtotal)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-ink">
                        +{formatVND(item.total_commission)}
                      </p>
                      <span
                        className={
                          "mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold " +
                          status.style
                        }
                      >
                        {status.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {hasMore && onOpenAll && (
              <button
                type="button"
                onClick={onOpenAll}
                className="mt-2 pt-2.5 border-t border-hairline-soft w-full flex items-center justify-center gap-1 text-[13px] font-semibold text-brand active:opacity-75"
              >
                <span>Xem tất cả ({rows.length} giao dịch)</span>
                <ArrowRight2 size={14} variant="Linear" aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default function AffiliatePage({ view = "overview" }: { view?: View }) {
  const customer = useAtomValue(customerAtom);
  const initialized = useAtomValue(authInitializedAtom);
  const navigate = useNavigate();
  const customerId = customer?.id;
  const [result, setResult] = useState<LoadResult | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<ReferralFilter>("all");
  const [withdrawGuideOpen, setWithdrawGuideOpen] = useState(false);

  useEffect(() => {
    if (!customerId) return;
    let active = true;
    const request =
      view === "overview" || view === "commissions"
        ? fetchCommissions(customerId)
        : Promise.resolve([]);
    void Promise.all([fetchAffiliateData(customerId), request]).then(
      ([data, commissions]) => {
        if (active) setResult({ customerId, view, data: { ...data, commissions } });
      },
      (error) => {
        console.error("[affiliate] Failed to load:", error);
        if (active) setResult({ customerId, view, data: null });
      },
    );

    return () => {
      active = false;
    };
  }, [customerId, retry, view]);

  function retryLoad() {
    setResult(null);
    setRetry((count) => count + 1);
  }

  const current = result?.customerId === customerId && result?.view === view ? result : null;
  let contents;
  if (!initialized) {
    contents = (
      <p role="status" className="px-2 py-10 text-center text-sm text-muted">
        Đang kiểm tra liên kết thành viên…
      </p>
    );
  } else if (!customer) {
    contents = (
      <section className={card + " space-y-3"}>
        <h2 className="text-base font-semibold text-ink">Liên kết thành viên</h2>
        <p className="text-sm text-muted">
          Liên kết qua Zalo để chia sẻ lời mời và xem danh sách giới thiệu của bạn.
        </p>
        <Button
          fullWidth
          type="button"
          onClick={() =>
            navigate("/auth", {
              state: {
                redirectTo:
                  view === "referrals"
                    ? "/affiliate/referrals"
                    : view === "commissions"
                      ? "/affiliate/commissions"
                      : "/affiliate",
                reason: "Liên kết thành viên để dùng tính năng giới thiệu.",
              },
            })
          }
        >
          Liên kết thành viên
        </Button>
      </section>
    );
  } else if (!current) {
    contents = (
      <p role="status" className="px-2 py-10 text-center text-sm text-muted">
        Đang tải dữ liệu giới thiệu…
      </p>
    );
  } else if (!current.data) {
    contents = (
      <div role="alert" className={card + " space-y-3"}>
        <p className="text-sm text-muted">Chưa tải được dữ liệu giới thiệu. Vui lòng thử lại.</p>
        <Button type="button" variant="secondary" onClick={retryLoad}>
          Thử lại
        </Button>
      </div>
    );
  } else {
    const { stats, referees, commissions } = current.data;
    contents =
      view === "referrals" ? (
        <ReferralList
          referees={referees}
          referrer={stats.referrer}
          filter={filter}
          onFilter={setFilter}
        />
      ) : view === "commissions" ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className={card + " !p-3.5"}>
              <p className="text-xs font-medium text-muted">Đã duyệt</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-success-text">
                {formatVND(stats.total_approved)}
              </p>
            </div>
            <div className={card + " !p-3.5"}>
              <p className="text-xs font-medium text-muted">Đang chờ</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-accent">
                {formatVND(stats.total_pending)}
              </p>
            </div>
          </div>
          <CommissionHistory key={`commissions-full-${customer.id}`} items={commissions} />
        </div>
      ) : (
        <div className="space-y-5">
          <DashboardCard
            stats={stats}
            refereesCount={referees.length}
            ordersCount={commissions.length}
            onOpenWithdrawGuide={() => setWithdrawGuideOpen(true)}
            onOpenReferrals={() => navigate("/affiliate/referrals")}
            onOpenCommissions={() => navigate("/affiliate/commissions")}
          />

          {/* Khối Kiếm tiền ngay */}
          <section className="space-y-2.5">
            <h2 className="text-[16px] font-bold text-ink px-0.5">Kiếm tiền ngay</h2>
            <div className="rounded-[20px] border border-brand/20 bg-surface p-4 shadow-card space-y-4">
              <ReferralSteps />
              <ShareInvitation
                key={`share-${customer.id}`}
                phone={customer.phone}
                buttonLabel="Chia sẻ để kiếm tiền"
              />
            </div>
          </section>

          {/* Khối Danh sách người vào App (hiển thị tối đa 5) */}
          <FriendPreviewCard
            referees={referees}
            onOpenAll={() => navigate("/affiliate/referrals")}
          />

          {/* Khối Lịch sử ghi nhận (hiển thị tối đa 5) */}
          <CommissionHistory
            key={`commissions-${customer.id}`}
            items={commissions}
            limit={5}
            onOpenAll={() => navigate("/affiliate/commissions")}
          />

          {/* Khối Hướng dẫn rút hoa hồng */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-[16px] font-bold text-ink">Hướng dẫn rút hoa hồng</h2>
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                Chuyển khoản
              </span>
            </div>
            <div className={card + " space-y-3"}>
              <WithdrawStepsList compact />
              <div className="space-y-2 border-t border-hairline-soft pt-3">
                <Button
                  type="button"
                  fullWidth
                  leftIcon={<MessageText size={18} variant="Linear" aria-hidden="true" />}
                  onClick={() =>
                    void openSupportChat(buildWithdrawMessage(stats.balance, customer.phone))
                  }
                  className="!rounded-xl !bg-[#0754bf] !font-semibold"
                >
                  Nhắn Zalo OA để rút tiền
                </Button>
                <button
                  type="button"
                  onClick={dialHotline}
                  className="flex min-h-10 w-full items-center justify-center gap-1.5 text-xs font-semibold text-muted active:text-brand"
                >
                  <Call size={15} variant="Linear" aria-hidden="true" />
                  Hotline hỗ trợ: {HOTLINE_NUMBER} ({HOTLINE_HOURS})
                </button>
              </div>
            </div>
          </section>

          <WithdrawGuideSheet
            open={withdrawGuideOpen}
            onClose={() => setWithdrawGuideOpen(false)}
            balance={stats.balance}
            phone={customer.phone}
          />
        </div>
      );
  }

  return (
    <Page noBottomNavSpace className="!bg-canvas">
      <div className="mx-auto max-w-xl pb-6">{contents}</div>
    </Page>
  );
}
