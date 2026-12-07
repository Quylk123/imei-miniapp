import { ArrowRight2, Call, User } from "iconsax-react";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Button from "@/components/ui/button";
import brandLogo from "@/static/figma/brand-logo.png";
import {
  authBootstrapErrorAtom,
  authErrorAtom,
  authInitializedAtom,
  authLoadingAtom,
  authNeedsSignInAtom,
  autoLoginAtom,
  customerAtom,
  registerMemberAtom,
} from "@/state/atoms";

interface AuthLocationState {
  redirectTo?: string;
  reason?: string;
}

export default function AuthPage({
  embedded = false,
  reason,
}: {
  embedded?: boolean;
  reason?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const registerMember = useSetAtom(registerMemberAtom);
  const isLoading = useAtomValue(authLoadingAtom);
  const authError = useAtomValue(authErrorAtom);
  const initialized = useAtomValue(authInitializedAtom);
  const bootstrapError = useAtomValue(authBootstrapErrorAtom);
  const needsSignIn = useAtomValue(authNeedsSignInAtom);
  const customer = useAtomValue(customerAtom);
  const retryAuth = useSetAtom(autoLoginAtom);
  const state = (location.state as AuthLocationState | null) ?? {};
  const destination = state.redirectTo ?? "/";

  useEffect(() => {
    if (!embedded && initialized && customer && !bootstrapError) {
      navigate(destination, { replace: true });
    }
  }, [bootstrapError, customer, destination, embedded, initialized, navigate]);

  const onRegister = async () => {
    try {
      await registerMember();
    } catch {
      // Error is already set in authErrorAtom
    }
  };

  if (!initialized || (!embedded && customer && !bootstrapError)) {
    return (
      <p role="status" className="py-xxl text-center text-[14px] text-muted">
        Đang khôi phục phiên đăng nhập…
      </p>
    );
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-base py-lg text-center">
        <img
          src={brandLogo}
          alt="Viễn Thông 88"
          className="h-16 w-auto object-contain mb-5"
        />

        <h1 className="text-[26px] leading-[1.25] font-bold text-ink tracking-[-0.4px]">
          {needsSignIn ? "Đăng nhập lại bằng Zalo" : "Liên kết thành viên"}
        </h1>

        <p className="text-[14px] leading-[1.5] text-muted mt-2 max-w-[320px]">
          {needsSignIn
            ? "Đăng nhập bằng tài khoản Zalo của bạn để tiếp tục xem SIM và đơn hàng."
            : reason ??
              state.reason ??
              "Liên kết qua Zalo để quản lý SIM, theo dõi đơn hàng và xem ưu đãi của bạn."}
        </p>

        {/* Card thông tin liên kết chuẩn Figma 29:945 */}
        <div className="mt-6 w-full max-w-[360px] bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card text-left space-y-3">
          <div className="text-[15px] font-bold text-ink">
            Thông tin dùng để liên kết
          </div>
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <User size={18} variant="Linear" />
            </span>
            <span className="flex-1 text-[13px] font-semibold text-ink">
              Tên và ảnh đại diện từ Zalo
            </span>
            <ArrowRight2 size={14} variant="Linear" className="text-muted shrink-0" />
          </div>
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Call size={18} variant="Linear" />
            </span>
            <span className="flex-1 text-[13px] font-semibold text-ink">
              Số điện thoại từ Zalo
            </span>
            <ArrowRight2 size={14} variant="Linear" className="text-muted shrink-0" />
          </div>
        </div>

        {bootstrapError && (
          <div
            role="alert"
            className="mt-4 w-full max-w-[360px] rounded-[14px] bg-danger-bg p-3.5 text-danger-text space-y-2"
          >
            <p className="text-[13px] font-medium">{bootstrapError}</p>
            <Button
              size="sm"
              onClick={() => void retryAuth()}
              disabled={isLoading || !initialized}
            >
              Thử khôi phục phiên
            </Button>
          </div>
        )}

        {authError && (
          <div className="mt-4 w-full max-w-[360px] px-4 py-3 rounded-[14px] bg-danger-bg text-danger-text text-[13px] leading-[1.45]">
            {authError}
          </div>
        )}
      </div>

      <div
        className="shrink-0 bg-surface border-t border-hairline-soft px-base pt-3"
        style={{
          paddingBottom: `calc(${embedded ? 88 : 16}px + env(safe-area-inset-bottom, 0px))`,
        }}
      >
        <Button fullWidth onClick={onRegister} disabled={isLoading || !initialized}>
          {isLoading
            ? "Đang xử lý..."
            : needsSignIn
              ? "Đăng nhập lại bằng Zalo"
              : "Đăng nhập bằng Zalo"}
        </Button>
      </div>
    </div>
  );
}
