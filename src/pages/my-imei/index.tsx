import { Scan, SearchNormal1, Simcard1 } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import EmptyState from "@/components/common/empty-state";
import { ImeiCardSkeleton } from "@/components/common/skeleton";
import { SearchOverlay } from "@/components/home/search-pill";
import ImeiCard from "@/components/imei/imei-card";
import PageHero from "@/components/layout/page-hero";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { fetchMyTransferRequests, type MyTransferRequest } from "@/data/supabase";
import { daysUntil, displayImei, formatRelative } from "@/lib/format";
import AuthPage from "@/pages/auth";
import {
  authBootstrapErrorAtom,
  authInitializedAtom,
  authLoadingAtom,
  customerAtom,
  customerDataLoadingAtom,
  myImeisAtom,
  myImeisErrorAtom,
  refreshCustomerDataAtom,
} from "@/state/atoms";
import type { IMEI, IMEIStatus } from "@/types";

const STATUS_RANK: Record<IMEIStatus, number> = {
  new: 0,
  sold: 0,
  pending_activation: 0,
  locked: 1,
  activated: 2,
  recalled: 3,
};

const expiryTime = (imei: IMEI) =>
  imei.expiry_date ? new Date(imei.expiry_date).getTime() : 0;
const createdTime = (imei: IMEI) =>
  imei.created_at ? new Date(imei.created_at).getTime() : 0;

const compareImeis = (a: IMEI, b: IMEI) => {
  const ra = STATUS_RANK[a.status] ?? 99;
  const rb = STATUS_RANK[b.status] ?? 99;
  if (ra !== rb) return ra - rb;
  if (ra === 2) return expiryTime(a) - expiryTime(b);
  if (ra === 1) return expiryTime(b) - expiryTime(a);
  return createdTime(b) - createdTime(a);
};

const needsRenewal = (imei: IMEI) => {
  if (imei.status === "pending_activation" || imei.status === "locked") return true;
  if (imei.status === "activated" && imei.expiry_date) {
    return daysUntil(imei.expiry_date) <= 30;
  }
  return false;
};

type FilterTab = "all" | "renew" | "active" | "transfer";

export default function MyImeiPage() {
  const navigate = useNavigate();

  const customer = useAtomValue(customerAtom);
  const authInitialized = useAtomValue(authInitializedAtom);
  const authLoading = useAtomValue(authLoadingAtom);
  const imeis = useAtomValue(myImeisAtom);
  const refresh = useSetAtom(refreshCustomerDataAtom);
  const bootstrapError = useAtomValue(authBootstrapErrorAtom);
  const dataLoading = useAtomValue(customerDataLoadingAtom);
  const dataError = useAtomValue(myImeisErrorAtom);

  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [transferRequests, setTransferRequests] = useState<MyTransferRequest[]>([]);

  const visibleImeis = useMemo(
    () => imeis.filter((imei) => imei.status !== "recalled"),
    [imeis],
  );

  const renewImeis = useMemo(
    () => visibleImeis.filter(needsRenewal).sort(compareImeis),
    [visibleImeis],
  );
  const activeImeis = useMemo(
    () => visibleImeis.filter((i) => !needsRenewal(i)).sort(compareImeis),
    [visibleImeis],
  );

  const query = search.replace(/\s+/g, "").toUpperCase();
  const displayedImeis = useMemo(() => {
    if (tab === "renew") return renewImeis;
    if (tab === "active") return activeImeis;
    return [...visibleImeis].sort(compareImeis);
  }, [tab, renewImeis, activeImeis, visibleImeis]);

  const searchResults = useMemo(() => {
    if (!query) return [];
    return [...visibleImeis]
      .filter((imei) => imei.imei_number.toUpperCase().includes(query))
      .sort(compareImeis);
  }, [visibleImeis, query]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearch("");
  };

  const visibleTransferRequests = useMemo(() => {
    const fourteenDaysMs = 14 * 86400000;
    const now = Date.now();
    return transferRequests.filter((req) => {
      if (req.status === "pending") return true;
      if (req.status === "rejected") {
        const refTime = req.reviewed_at ?? req.created_at;
        return now - new Date(refTime).getTime() <= fourteenDaysMs;
      }
      return false;
    });
  }, [transferRequests]);

  useEffect(() => {
    if (!authInitialized || authLoading || !customer) return;
    void refresh();
    let cancelled = false;
    fetchMyTransferRequests()
      .then((rows) => {
        if (!cancelled) setTransferRequests(rows);
      })
      .catch(() => {
        // Non-blocking secondary info
      });
    return () => {
      cancelled = true;
    };
  }, [authInitialized, authLoading, customer, refresh]);

  if (!authInitialized) {
    return (
      <Page hero={<PageHero title="SIM của tôi" subtitle="Đang tải thông tin" />}>
        <p role="status" className="py-lg text-center text-muted">
          Đang khôi phục phiên đăng nhập…
        </p>
      </Page>
    );
  }

  if (!customer || bootstrapError) {
    return (
      <AuthPage
        embedded
        reason="Đăng nhập để xem và gia hạn SIM của bạn. Vui lòng dùng số điện thoại Zalo đã mua SIM để tìm lại SIM cũ."
      />
    );
  }

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: "all", label: `Tất cả (${visibleImeis.length})` },
    { key: "renew", label: `Cần gia hạn (${renewImeis.length})` },
    { key: "active", label: `Đang hoạt động (${activeImeis.length})` },
    { key: "transfer", label: `Đổi chủ (${visibleTransferRequests.length})` },
  ];

  return (
    <Page
      hero={
        <PageHero
          title="SIM của tôi"
          trailing={
            visibleImeis.length > 0 ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Tìm SIM theo IMEI"
                className="w-10 h-10 rounded-full bg-surface border border-hairline-soft flex items-center justify-center text-brand shadow-card active:bg-surface-subtle transition-colors"
              >
                <SearchNormal1 size={18} variant="Linear" />
              </button>
            ) : undefined
          }
        />
      }
    >
      {dataError && (
        <div
          role="alert"
          className="mb-4 rounded-[16px] bg-danger-bg border border-danger-text/20 p-4 text-danger-text space-y-2"
        >
          <p className="text-[13px] font-medium">{dataError}</p>
          <Button size="sm" onClick={() => void refresh()} disabled={dataLoading}>
            Thử tải lại
          </Button>
        </div>
      )}

      {dataLoading && visibleImeis.length === 0 && (
        <div role="status" className="space-y-3">
          <span className="sr-only">Đang tải SIM của bạn...</span>
          <ImeiCardSkeleton />
          <ImeiCardSkeleton />
          <ImeiCardSkeleton />
        </div>
      )}

      {/* Filter pills có gradient mờ mép phải gợi ý vuốt ngang */}
      {(visibleImeis.length > 0 || visibleTransferRequests.length > 0) && (
        <div className="relative -mx-base mb-4">
          <div className="px-base pr-8 overflow-x-auto no-scrollbar">
            <div className="flex gap-2 min-w-max py-0.5">
              {filterTabs.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`h-9 px-3.5 rounded-full text-[12px] transition-colors whitespace-nowrap border ${
                      active
                        ? "bg-brand-soft border-brand text-brand font-bold"
                        : "bg-surface border-hairline-soft text-body font-semibold"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent"
          />
        </div>
      )}

      {/* Tab Đổi chủ */}
      {tab === "transfer" ? (
        visibleTransferRequests.length === 0 ? (
          <EmptyState
            icon={<Simcard1 size={28} variant="Linear" />}
            title="Chưa có yêu cầu đổi chủ"
            description="Khi bạn quét QR một SIM đã có chủ và gửi yêu cầu tiếp nhận, trạng thái duyệt sẽ hiển thị tại đây."
          />
        ) : (
          <div className="space-y-3">
            {visibleTransferRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-[16px] border border-hairline-soft bg-surface p-4 shadow-card space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[14px] font-bold text-ink">
                    {displayImei(req.imei_number)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      req.status === "pending"
                        ? "bg-warning-bg text-warning-text"
                        : "bg-danger-bg text-danger-text"
                    }`}
                  >
                    {req.status === "pending" ? "Chờ duyệt" : "Bị từ chối"}
                  </span>
                </div>
                <div className="text-[12px] text-muted">
                  Gửi {formatRelative(req.created_at)}
                </div>
                {req.status === "rejected" && req.review_note && (
                  <p className="text-[13px] text-danger-text pt-1">
                    Lý do: {req.review_note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      ) : visibleImeis.length === 0 ? (
        dataLoading || dataError ? null : (
          <EmptyState
            icon={<Simcard1 size={30} variant="Linear" />}
            title="Chưa có SIM nào"
            description="Quét QR trên thiết bị hoặc thẻ SIM để liên kết và kích hoạt gói cước."
            action={
              <Button
                onClick={() => navigate("/scan")}
                leftIcon={<Scan size={18} variant="Linear" />}
              >
                Quét QR liên kết
              </Button>
            }
          />
        )
      ) : displayedImeis.length === 0 ? (
        <div className="bg-surface rounded-[16px] border border-hairline-soft py-xl px-base text-center text-[14px] text-muted">
          Không tìm thấy SIM phù hợp.
        </div>
      ) : (
        <div className="space-y-3">
          {displayedImeis.map((imei) => (
            <ImeiCard key={imei.id} imei={imei} />
          ))}
        </div>
      )}

      {/* CTA Liên kết SIM bằng mã QR */}
      {visibleImeis.length > 0 && (
        <div className="mt-5">
          <Button
            variant="soft"
            fullWidth
            leftIcon={<Scan size={18} variant="Linear" />}
            onClick={() => navigate("/scan")}
          >
            Liên kết SIM bằng mã QR
          </Button>
        </div>
      )}

      <SearchOverlay
        open={searchOpen}
        value={search}
        onChange={setSearch}
        onClose={closeSearch}
        placeholder="Tìm theo số IMEI trên tem..."
      >
        {!query ? (
          <p className="text-[13px] text-muted text-center pt-6 px-6">
            Nhập một phần số IMEI in trên tem thiết bị hoặc thẻ SIM để tìm nhanh.
          </p>
        ) : searchResults.length === 0 ? (
          <div className="flex flex-col items-center text-center pt-10 px-6">
            <span className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center">
              <SearchNormal1 size={28} variant="Linear" />
            </span>
            <div className="text-[15px] font-bold text-ink mt-4">Không tìm thấy SIM phù hợp</div>
            <div className="text-[13px] text-muted mt-1">Kiểm tra lại số IMEI trên tem.</div>
          </div>
        ) : (
          <section>
            <div className="text-[13px] text-muted mb-2.5">{searchResults.length} SIM phù hợp</div>
            <div className="space-y-3">
              {searchResults.map((imei) => (
                <ImeiCard key={imei.id} imei={imei} />
              ))}
            </div>
          </section>
        )}
      </SearchOverlay>
    </Page>
  );
}
