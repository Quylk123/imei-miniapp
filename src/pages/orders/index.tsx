import { Receipt2 } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import EmptyState from "@/components/common/empty-state";
import { OrderRowSkeleton } from "@/components/common/skeleton";
import PageHero from "@/components/layout/page-hero";
import OrderRow from "@/components/orders/order-row";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import {
  customerDataLoadingAtom,
  myOrdersAtom,
  myOrdersErrorAtom,
  refreshCustomerDataAtom,
} from "@/state/atoms";

type Filter = "physical" | "imei";

const filters: { id: Filter; label: string }[] = [
  { id: "physical", label: "Lịch sử đơn hàng" },
  { id: "imei", label: "Thanh toán gói cước" },
];

export default function OrdersPage() {
  const navigate = useNavigate();
  const orders = useAtomValue(myOrdersAtom);
  const error = useAtomValue(myOrdersErrorAtom);
  const loading = useAtomValue(customerDataLoadingAtom);
  const refresh = useSetAtom(refreshCustomerDataAtom);
  const [filter, setFilter] = useState<Filter>("physical");

  useEffect(() => {
    refresh();
  }, [refresh]);

  const physicalOrders = orders.filter((o) => o.kind === "physical");
  const imeiOrders = orders.filter((o) => o.kind === "imei");
  const visible = filter === "physical" ? physicalOrders : imeiOrders;

  return (
    <Page hero={<PageHero title="Đơn hàng" />}>
      <div className="space-y-4">
        {/* Sliding Pill Segmented Control — giữ nguyên font-semibold (0 layout shift) */}
        <div
          role="tablist"
          aria-label="Phân loại đơn hàng"
          className="relative grid grid-cols-2 p-1 rounded-[15px] bg-[#E8EFF8] border border-hairline-soft"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[11px] bg-surface shadow-card transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              filter === "imei" ? "translate-x-full" : "translate-x-0"
            }`}
          />
          {filters.map((f) => {
            const active = filter === f.id;
            const count = f.id === "physical" ? physicalOrders.length : imeiOrders.length;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`relative z-10 h-10 px-2 rounded-[11px] text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  active ? "text-brand" : "text-muted"
                }`}
              >
                <span>{f.label}</span>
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

        {error && (
          <div
            role="alert"
            className="rounded-[16px] bg-danger-bg border border-danger-text/20 p-4 text-danger-text space-y-2"
          >
            <p className="text-[13px] font-medium">{error}</p>
            <Button size="sm" onClick={() => void refresh()} disabled={loading}>
              Thử tải lại
            </Button>
          </div>
        )}

        {loading && visible.length === 0 && (
          <div role="status" className="space-y-3">
            <span className="sr-only">Đang tải đơn hàng...</span>
            <OrderRowSkeleton />
            <OrderRowSkeleton />
          </div>
        )}

        {visible.length === 0 ? (
          loading || error ? null : (
            <EmptyState
              icon={<Receipt2 size={30} variant="Linear" />}
              title={
                filter === "physical"
                  ? "Chưa có đơn sản phẩm"
                  : "Chưa có đơn gói cước"
              }
              description={
                filter === "physical"
                  ? "Mua sản phẩm tại Trang chủ để xem đơn hàng tại đây."
                  : "Kích hoạt hoặc gia hạn gói cước SIM để xem giao dịch tại đây."
              }
              action={
                <Button onClick={() => navigate(filter === "physical" ? "/" : "/my-imei")}>
                  {filter === "physical" ? "Khám phá sản phẩm" : "SIM của tôi"}
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-3">
            {visible.map((o) => (
              <OrderRow key={o.id} order={o} />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
