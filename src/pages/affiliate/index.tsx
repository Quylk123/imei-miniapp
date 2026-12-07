import { ArrowRight2, MessageText, MoneyRecive, People } from "iconsax-react";
import { useAtomValue } from "jotai";
import { useEffect, useState } from "react";
import { useNavigate } from "zmp-ui";

import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { fetchAffiliateData, fetchCommissions } from "@/data/supabase";
import { formatVND } from "@/lib/format";
import { openSupportChat } from "@/lib/support";
import { authInitializedAtom, customerAtom } from "@/state/atoms";
import type { AffiliateCommission, AffiliateStats } from "@/types";

import { ReferralList, ReferrerCard, type ReferralFilter } from "./referrals";
import ShareInvitation from "./share-invitation";

type View = "overview" | "referrals";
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
  pending: { label: "Đang chờ", style: "bg-[#fff1e4] text-[#8c3707]" },
  approved: { label: "Đã duyệt", style: "bg-[#e4f5eb] text-[#15613c]" },
  cancelled: { label: "Đã hủy", style: "bg-[#fdebea] text-[#a6262f]" },
};

const card = "rounded-2xl border border-[#cbd8e7] bg-white p-4";

function Balance({ stats }: { stats: AffiliateStats }) {
  return (
    <section className="overflow-hidden rounded-[20px] bg-[#073775] p-4 text-white">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm text-white/90">Có thể nhận</h2>
          <p className="mt-1 break-words text-[28px] font-bold leading-tight tabular-nums">{formatVND(stats.balance)}</p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#ffdaab]">
          <MoneyRecive size={24} variant="Linear" aria-hidden="true" />
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/25 pt-3">
        {[
          ["Đã duyệt", stats.total_approved],
          ["Đang chờ", stats.total_pending],
          ["Đã chi trả", stats.total_withdrawn],
        ].map(([label, amount]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-white/80">{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold tabular-nums">{formatVND(Number(amount))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CommissionHistory({ items }: { items: AffiliateCommission[] }) {
  const [filter, setFilter] = useState<CommissionFilter>("all");
  const rows = items.filter((item) => filter === "all" || item.status === filter);

  return (
    <section className={card}>
      <h2 className="text-base font-semibold text-[#102747]">Lịch sử ghi nhận</h2>
      <div role="group" aria-label="Lọc lịch sử ghi nhận" className="mt-3 flex flex-wrap gap-2">
        {COMMISSION_FILTERS.map(({ key, label }) => (
          <button
            key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
            className={
              "min-h-11 rounded-xl px-3 text-xs font-semibold " +
              (filter === key ? "bg-[#e7f2ff] text-[#0754bf]" : "bg-[#f4f7fb] text-[#53647c]")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-3 rounded-xl bg-[#f4f7fb] p-4 text-center text-sm text-[#53647c]">
          {filter === "all" ? "Chưa có khoản ghi nhận nào." : "Không có khoản ghi nhận ở trạng thái này."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#e9eff6]">
          {rows.map((item) => {
            const status = COMMISSION_STATUSES[item.status];
            return (
              <li key={item.id} className="flex items-start gap-2.5 py-3">
                {item.product_thumbnail && (
                  <img src={item.product_thumbnail} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg bg-[#f4f7fb] object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-[#102747]">{item.product_name}</p>
                  <p className="mt-1 break-words text-xs text-[#53647c]">Người mua: {item.referee_name}</p>
                  <p className="mt-1 text-xs text-[#53647c]">Đơn #{item.order_id} · {item.commission_rate}% trên {formatVND(item.item_subtotal)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-[#102747]">+{formatVND(item.total_commission)}</p>
                  <span className={"mt-1 inline-block rounded-full px-2 py-1 text-[11px] font-semibold " + status.style}>
                    {status.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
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

  useEffect(() => {
    if (!customerId) return;
    let active = true;
    const request = view === "overview" ? fetchCommissions(customerId) : Promise.resolve([]);
    void Promise.all([fetchAffiliateData(customerId), request]).then(
      ([data, commissions]) => {
        if (active) setResult({ customerId, view, data: { ...data, commissions } });
      },
      (error) => {
        console.error("[affiliate] Failed to load:", error);
        if (active) setResult({ customerId, view, data: null });
      },
    );

    return () => { active = false; };
  }, [customerId, retry, view]);

  function retryLoad() {
    setResult(null);
    setRetry((count) => count + 1);
  }

  const current = result?.customerId === customerId && result?.view === view ? result : null;
  let contents;
  if (!initialized) {
    contents = <p role="status" className="px-2 py-10 text-center text-sm text-[#53647c]">Đang kiểm tra liên kết thành viên…</p>;
  } else if (!customer) {
    contents = (
      <section className={card + " space-y-3"}>
        <h2 className="text-base font-semibold text-[#102747]">Liên kết thành viên</h2>
        <p className="text-sm text-[#53647c]">Liên kết qua Zalo để chia sẻ lời mời và xem danh sách giới thiệu của bạn.</p>
        <Button fullWidth type="button" onClick={() => navigate("/auth", {
          state: { redirectTo: view === "referrals" ? "/affiliate/referrals" : "/affiliate", reason: "Liên kết thành viên để dùng tính năng giới thiệu." },
        })}>
          Liên kết thành viên
        </Button>
      </section>
    );
  } else if (!current) {
    contents = <p role="status" className="px-2 py-10 text-center text-sm text-[#53647c]">Đang tải dữ liệu giới thiệu…</p>;
  } else if (!current.data) {
    contents = (
      <div role="alert" className={card + " space-y-3"}>
        <p className="text-sm text-[#53647c]">Chưa tải được dữ liệu giới thiệu. Vui lòng thử lại.</p>
        <Button type="button" variant="secondary" onClick={retryLoad}>Thử lại</Button>
      </div>
    );
  } else {
    const { stats, referees, commissions } = current.data;
    const ordered = referees.filter((referral) => referral.has_ordered).length;
    contents = view === "referrals" ? (
      <ReferralList referees={referees} referrer={stats.referrer} filter={filter} onFilter={setFilter} />
    ) : (
      <>
        <Balance stats={stats} />
        <button
          type="button" onClick={() => navigate("/affiliate/referrals")}
          className={card + " flex w-full items-center gap-3 text-left active:bg-[#eef5ff]"}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7f2ff] text-[#0754bf]">
            <People size={21} variant="Linear" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-[#102747]">Danh sách giới thiệu</span>
            <span className="mt-0.5 block text-xs text-[#53647c]">{referees.length} người · {ordered} đã mua</span>
          </span>
          <ArrowRight2 size={18} variant="Linear" className="shrink-0 text-[#53647c]" aria-hidden="true" />
        </button>
        <ReferrerCard referrer={stats.referrer} />
        <ShareInvitation key={customer.id} phone={customer.phone} />
        <CommissionHistory key={customer.id} items={commissions} />
        <section className={card}>
          <h2 className="text-base font-semibold text-[#102747]">Hỗ trợ đối soát</h2>
          <p className="mt-1 text-sm text-[#53647c]">Liên hệ để được hỗ trợ nhận khoản đã duyệt.</p>
          <button type="button" onClick={() => void openSupportChat()} className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#0754bf]">
            <MessageText size={18} variant="Linear" aria-hidden="true" /> Nhắn Zalo OA
          </button>
        </section>
      </>
    );
  }

  return <Page noBottomNavSpace className="!bg-[#f4f7fb]"><div className="mx-auto max-w-xl space-y-3 pb-4">{contents}</div></Page>;
}
