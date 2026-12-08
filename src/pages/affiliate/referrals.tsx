import { People, UserOctagon } from "iconsax-react";

import { formatRelative } from "@/lib/format";
import type { AffiliateStats, Referral } from "@/types";

export type ReferralFilter = "all" | "ordered" | "notOrdered";

const FILTERS: { key: ReferralFilter; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "ordered", label: "Đã mua" },
  { key: "notOrdered", label: "Chưa mua" },
];

function Avatar({ name, image }: { name: string; image?: string }) {
  return image ? (
    <img
      src={image}
      alt=""
      loading="lazy"
      className="h-10 w-10 shrink-0 rounded-full bg-brand/10 object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 font-semibold text-brand"
    >
      {name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}
    </span>
  );
}

export function ReferrerCard({ referrer }: { referrer?: AffiliateStats["referrer"] }) {
  return (
    <section className="flex items-center gap-3 rounded-2xl border border-[#cbd8e7] bg-[#eef5ff] p-4">
      {referrer ? (
        <Avatar name={referrer.name} image={referrer.avatar_url} />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <UserOctagon size={21} variant="Linear" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <h2 className="text-xs font-medium text-[#53647c]">Người giới thiệu bạn</h2>
          {referrer?.type === "dealer" && (
            <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">
              Đại lý
            </span>
          )}
        </div>
        <p className="mt-0.5 break-words text-[15px] font-semibold text-[#102747]">
          {referrer?.name || "Chưa ghi nhận người giới thiệu"}
        </p>
      </div>
    </section>
  );
}

interface ReferralListProps {
  referees: Referral[];
  referrer?: AffiliateStats["referrer"];
  filter: ReferralFilter;
  onFilter: (filter: ReferralFilter) => void;
}

export function ReferralList({ referees, referrer, filter, onFilter }: ReferralListProps) {
  const ordered = referees.filter((referral) => referral.has_ordered).length;
  const counts = { all: referees.length, ordered, notOrdered: referees.length - ordered };
  const rows = referees.filter((referral) =>
    filter === "all" || Boolean(referral.has_ordered) === (filter === "ordered")
  );

  return (
    <>
      <ReferrerCard referrer={referrer} />
      <section className="space-y-3">
        <h2 className="px-1 text-base font-semibold text-[#102747]">Bạn đã giới thiệu</h2>
        <div role="group" aria-label="Lọc theo trạng thái mua hàng" className="grid grid-cols-3 gap-1 rounded-2xl bg-[#e9eff6] p-1">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => onFilter(key)}
              className={
                "min-h-11 rounded-xl px-1 text-xs font-semibold " +
                (filter === key ? "bg-white text-[#0754bf] shadow-sm" : "text-[#53647c] active:bg-white/70")
              }
            >
              {label} <span className="ml-0.5 tabular-nums">{counts[key]}</span>
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-[#cbd8e7] bg-white px-4 py-8 text-center">
            <People size={30} variant="Linear" className="mx-auto mb-3 text-brand" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#102747]">
              {filter === "all" ? "Bạn chưa giới thiệu ai" :
                filter === "ordered" ? "Chưa có người đã mua" : "Không có người chưa mua"}
            </p>
            {filter === "all" && <p className="mt-1 text-sm text-[#53647c]">Chia sẻ link giới thiệu để mời bạn bè.</p>}
          </div>
        ) : (
          <ul className="divide-y divide-[#e9eff6] overflow-hidden rounded-2xl border border-[#cbd8e7] bg-white">
            {rows.map((referral) => {
              const name = referral.referee_name || "Khách hàng";
              return (
                <li key={referral.id} className="flex items-center gap-3 px-3 py-3.5">
                  <Avatar name={name} image={referral.referee_avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-[#102747]">{name}</p>
                    <p className="mt-0.5 text-xs text-[#53647c]">Tham gia {formatRelative(referral.created_at)}</p>
                  </div>
                  <span className={
                    "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold " +
                    (referral.has_ordered ? "bg-[#e4f5eb] text-[#15613c]" : "bg-[#e9eff6] text-[#53647c]")
                  }>
                    {referral.has_ordered ? "Đã mua" : "Chưa mua"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
