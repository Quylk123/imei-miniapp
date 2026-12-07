import {
  ArrowRight2,
  Box1,
  Call,
  Headphone,
  InfoCircle,
  Logout,
  Receipt2,
  Share,
  ShieldTick,
  Simcard1,
  Sms,
  TickCircle,
  TruckFast,
  User,
} from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useNavigate } from "react-router-dom";

import PageHero from "@/components/layout/page-hero";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import {
  HOTLINE_HOURS,
  HOTLINE_NUMBER,
  dialHotline,
  openSupportChat,
} from "@/lib/support";
import {
  authInitializedAtom,
  authNeedsSignInAtom,
  customerAtom,
  logoutAtom,
} from "@/state/atoms";

export default function AccountPage() {
  const navigate = useNavigate();
  const customer = useAtomValue(customerAtom);
  const authInitialized = useAtomValue(authInitializedAtom);
  const needsSignIn = useAtomValue(authNeedsSignInAtom);
  const logout = useSetAtom(logoutAtom);

  const openProtected = (path: string, reason: string) => {
    if (!customer) {
      navigate("/auth", { state: { redirectTo: path, reason } });
      return;
    }
    navigate(path);
  };

  const orderQuickSteps = [
    {
      label: "Chờ xác nhận",
      icon: Receipt2,
      boxClass: "bg-info-bg text-brand",
    },
    {
      label: "Đang đóng gói",
      icon: Box1,
      boxClass: "bg-warning-bg text-accent",
    },
    {
      label: "Đang giao",
      icon: TruckFast,
      boxClass: "bg-info-bg text-brand",
    },
    {
      label: "Đã giao",
      icon: TickCircle,
      boxClass: "bg-success-bg text-success-text",
    },
  ];

  return (
    <Page hero={<PageHero title="Tài khoản" variant="brand" />}>
      <div className="space-y-4">
        {/* Profile / Sign-in card nổi đè lên ranh giới dải xanh đậm */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-base -inset-x-base h-[60px] bg-brand-strong rounded-b-[24px]"
          />
          <section className="relative z-10 bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-float">
          {customer ? (
            <div className="flex items-center gap-3">
              {customer.avatar_url ? (
                <img
                  src={customer.avatar_url}
                  alt={customer.name}
                  className="w-12 h-12 rounded-[14px] object-cover shrink-0 bg-surface-subtle"
                />
              ) : (
                <div className="w-12 h-12 rounded-[14px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <User size={22} variant="Linear" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[16px] leading-[1.3] font-bold text-ink truncate">
                  {customer.name}
                </div>
                {customer.phone && (
                  <div className="text-[13px] text-muted tabular-nums truncate mt-0.5">
                    {customer.phone}
                  </div>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-success-bg text-success-text text-[11px] font-semibold shrink-0">
                Đã liên kết
              </span>
            </div>
          ) : !authInitialized ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[14px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                <User size={22} variant="Linear" />
              </div>
              <p role="status" className="text-[14px] text-muted">
                Đang khôi phục phiên đăng nhập…
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-[14px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <User size={22} variant="Linear" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[16px] font-bold text-ink">
                    {needsSignIn ? "Đăng nhập lại bằng Zalo" : "Đăng nhập bằng Zalo"}
                  </div>
                  <div className="text-[13px] text-muted mt-0.5">
                    Xem SIM và theo dõi đơn hàng của bạn.
                  </div>
                </div>
              </div>
              <Button
                fullWidth
                size="md"
                onClick={() =>
                  navigate("/auth", {
                    state: { reason: "Đăng nhập để dùng đầy đủ ứng dụng." },
                  })
                }
              >
                {needsSignIn ? "Đăng nhập lại bằng Zalo" : "Liên kết ngay"}
              </Button>
            </div>
          )}
        </section>
        </div>

        {/* Đơn hàng của tôi */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[16px] font-bold text-ink">Đơn hàng của tôi</h2>
            <button
              type="button"
              onClick={() => openProtected("/orders", "Đăng nhập để xem lịch sử đơn hàng.")}
              className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-brand active:opacity-75"
            >
              Xem lịch sử
              <ArrowRight2 size={14} variant="Linear" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {orderQuickSteps.map((step) => {
              const StepIcon = step.icon;
              return (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => openProtected("/orders", "Đăng nhập để xem đơn hàng.")}
                  className="flex flex-col items-center text-center gap-1.5 active:opacity-80"
                >
                  <span
                    className={`w-10 h-10 rounded-[12px] flex items-center justify-center ${step.boxClass}`}
                  >
                    <StepIcon size={20} variant="Linear" />
                  </span>
                  <span className="text-[11px] leading-[1.25] font-semibold text-ink">
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Banner Chương trình giới thiệu */}
        <section className="vt88-hero-gradient rounded-[20px] p-5 text-white relative overflow-hidden shadow-card">
          <div className="pointer-events-none absolute -right-10 -bottom-10 w-40 h-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-4 -bottom-4 w-28 h-28 rounded-full border border-white/15" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-[18px] leading-[1.25] font-bold">
                Chương trình giới thiệu
              </h2>
              <p className="text-[12px] leading-[1.4] text-white/85 mt-1">
                Chia sẻ lời mời và theo dõi ghi nhận.
              </p>
              <button
                type="button"
                onClick={() => navigate("/affiliate")}
                className="mt-3.5 inline-flex items-center justify-center h-9 px-4 rounded-full bg-surface text-brand text-[13px] font-bold active:bg-brand-soft transition-colors"
              >
                Xem chương trình
              </button>
            </div>
            <div className="relative shrink-0">
              <span className="w-12 h-12 rounded-[14px] bg-surface text-brand flex items-center justify-center shadow-card">
                <Share size={22} variant="Linear" />
              </span>
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-[8px] bg-warning-bg text-accent flex items-center justify-center shadow-card">
                <User size={13} variant="Linear" />
              </span>
            </div>
          </div>
        </section>

        {/* Tiện ích & Thông tin */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2.5">
          <h2 className="text-[16px] font-bold text-ink">Tiện ích</h2>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => openProtected("/my-imei", "Đăng nhập để quản lý SIM của bạn.")}
              className="rounded-[14px] bg-surface-soft p-3 text-left active:bg-surface-subtle transition-colors"
            >
              <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center">
                <Simcard1 size={18} variant="Linear" />
              </span>
              <div className="text-[14px] font-bold text-ink mt-2">SIM của tôi</div>
              <div className="text-[11px] text-muted mt-0.5 line-clamp-1">
                Quản lý SIM và gói cước
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("/help")}
              className="rounded-[14px] bg-surface-soft p-3 text-left active:bg-surface-subtle transition-colors"
            >
              <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center">
                <Headphone size={18} variant="Linear" />
              </span>
              <div className="text-[14px] font-bold text-ink mt-2">
                Trung tâm hỗ trợ
              </div>
              <div className="text-[11px] text-muted mt-0.5 line-clamp-1">
                FAQ và hướng dẫn
              </div>
            </button>
          </div>

          <UtilityRow
            icon={<Sms size={18} variant="Linear" />}
            title="Liên hệ qua Zalo OA"
            subtitle="Nhắn tin với đội ngũ hỗ trợ"
            onClick={openSupportChat}
          />
          <UtilityRow
            icon={<Call size={18} variant="Linear" />}
            title="Hotline"
            subtitle={`${HOTLINE_NUMBER} · ${HOTLINE_HOURS}`}
            onClick={dialHotline}
          />
          <UtilityRow
            icon={<InfoCircle size={18} variant="Linear" />}
            title="Về chúng tôi"
            onClick={() => navigate("/about")}
          />
          <UtilityRow
            icon={<ShieldTick size={18} variant="Linear" />}
            title="Chính sách bảo mật"
            onClick={() => navigate("/privacy")}
          />
          <UtilityRow
            icon={<Box1 size={18} variant="Linear" />}
            title="Điều khoản sử dụng"
            onClick={() => navigate("/terms")}
          />
        </section>

        {customer && (
          <Button
            fullWidth
            variant="danger"
            leftIcon={<Logout size={18} variant="Linear" />}
            onClick={() => logout()}
          >
            Đăng xuất
          </Button>
        )}

        <p className="text-center text-[12px] text-muted pb-2">Phiên bản 1.0.0</p>
      </div>
    </Page>
  );
}

function UtilityRow({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-[14px] bg-surface-soft px-3 py-2.5 flex items-center gap-3 text-left active:bg-surface-subtle transition-colors"
    >
      <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[14px] font-bold text-ink truncate">{title}</span>
        {subtitle && (
          <span className="block text-[11px] text-muted truncate mt-0.5">
            {subtitle}
          </span>
        )}
      </span>
      <ArrowRight2 size={15} variant="Linear" className="text-muted shrink-0" />
    </button>
  );
}
