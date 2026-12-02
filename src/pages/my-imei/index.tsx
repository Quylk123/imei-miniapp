import { ArrowRight2, Scan, Simcard1 } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AuthPage from "@/pages/auth";
import EmptyState from "@/components/common/empty-state";
import ImeiCard from "@/components/imei/imei-card";
import PageHero from "@/components/layout/page-hero";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import { fetchMyTransferRequests, type MyTransferRequest } from "@/data/supabase";
import { displayImei, formatRelative } from "@/lib/format";
import { authInitializedAtom, authLoadingAtom, authBootstrapErrorAtom, customerDataLoadingAtom, myImeisErrorAtom, customerAtom, myImeisAtom, refreshCustomerDataAtom } from "@/state/atoms";
import type { IMEI, IMEIStatus } from "@/types";

// Thứ tự nhóm trạng thái: chưa kích hoạt → hết hạn → còn hạn → hủy.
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
  // Tiebreaker trong cùng nhóm
  if (ra === 2) return expiryTime(a) - expiryTime(b); // còn hạn: sắp hết trước
  if (ra === 1) return expiryTime(b) - expiryTime(a); // hết hạn: mới hết trước
  return createdTime(b) - createdTime(a);             // còn lại: mới tạo trước
};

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

  const [search, setSearch] = useState("");
  const [transferRequests, setTransferRequests] = useState<MyTransferRequest[]>([]);
  const visibleImeis = useMemo(() => imeis.filter((imei) => imei.status !== "recalled"), [imeis]);
  const query = search.replace(/\s+/g, "").toUpperCase();
  const sortedImeis = useMemo(() => visibleImeis
    .filter((imei) => imei.imei_number.toUpperCase().includes(query))
    .sort(compareImeis), [visibleImeis, query]);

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

  // Refresh mỗi khi user navigate vào trang này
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
        <p role="status" className="py-lg text-center text-muted">Đang khôi phục phiên đăng nhập…</p>
      </Page>
    );
  }

  if (!customer || bootstrapError) {
    return <AuthPage embedded reason="Đăng nhập để xem và gia hạn SIM của bạn. Vui lòng dùng số điện thoại Zalo đã mua SIM để tìm lại SIM cũ." />;
  }

  return (
    <Page
      hero={
        <PageHero
          title="SIM của tôi"
          subtitle={dataError ? "Chưa tải được danh sách SIM" : dataLoading && visibleImeis.length === 0 ? "Đang tải thông tin" : visibleImeis.length > 0 ? `${visibleImeis.length} SIM đã liên kết` : "Chưa có SIM nào"}
        />
      }
    >
      {dataError && <div role="alert" className="my-md text-danger">
        <p>{dataError}</p>
        <Button onClick={() => void refresh()} disabled={dataLoading}>Thử tải lại</Button>
      </div>}
      {dataLoading && <p role="status" className="py-md text-muted">Đang tải SIM của bạn...</p>}
      {visibleImeis.length > 0 && (
        <button
          onClick={() => navigate("/scan")}
          className="w-full flex items-center gap-md p-base rounded-md border border-hairline active:bg-surface-soft transition-colors"
        >
          <span className="w-10 h-10 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <Scan size={20} variant="Linear" />
          </span>
          <span className="flex-1 text-left">
            <span className="block text-[16px] leading-[1.25] font-semibold text-ink">
              Quét QR liên kết SIM
            </span>
            <span className="block text-[13px] leading-[1.23] text-muted mt-xxs">
              Đặt mã QR vào khung hình
            </span>
          </span>
          <ArrowRight2 size={18} variant="Linear" className="text-muted shrink-0" />
        </button>
      )}

      <div className="mt-lg">
        {visibleImeis.length > 0 && (
          <input
            type="search"
            aria-label="Tìm SIM theo IMEI"
            placeholder="Tìm theo số IMEI trên tem"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="mb-base w-full rounded-md border border-hairline bg-white p-base text-ink"
          />
        )}
        {visibleImeis.length === 0 ? (
          dataLoading || dataError ? null : (
          <EmptyState
            icon={<Simcard1 size={48} variant="Linear" />}
            title="Chưa có SIM nào"
            description="Quét QR để liên kết và kích hoạt gói cước."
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
        ) : sortedImeis.length === 0 ? (
          <p role="status" className="py-md text-center text-muted">Không tìm thấy SIM phù hợp.</p>
        ) : (
          <div className="space-y-md">
            {sortedImeis.map((imei) => (
              <ImeiCard key={imei.id} imei={imei} />
            ))}
          </div>
        )}
      </div>

      {visibleTransferRequests.length > 0 && (
        <section className="mt-lg space-y-sm">
          <h2 className="text-[14px] font-semibold text-ink">Yêu cầu đổi chủ</h2>
          <div className="space-y-xs">
            {visibleTransferRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-md border border-hairline bg-canvas p-base space-y-xxs"
              >
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-mono text-[14px] font-semibold text-ink">
                    {displayImei(req.imei_number)}
                  </span>
                  <span
                    className={`px-sm py-xxs rounded-full text-[11px] font-semibold ${
                      req.status === "pending"
                        ? "bg-[rgba(245,166,35,0.12)] text-[#7a4f00]"
                        : "bg-danger/10 text-danger"
                    }`}
                  >
                    {req.status === "pending" ? "Chờ duyệt" : "Bị từ chối"}
                  </span>
                </div>
                <div className="text-[12px] text-muted">
                  Gửi {formatRelative(req.created_at)}
                </div>
                {req.status === "rejected" && req.review_note && (
                  <p className="text-[13px] text-danger pt-xxs">
                    Lý do: {req.review_note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </Page>
  );
}
