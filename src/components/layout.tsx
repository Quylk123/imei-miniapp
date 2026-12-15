import { useSetAtom } from "jotai";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { getSystemInfo } from "zmp-sdk";
import { events, EventName, getRouteParams } from "zmp-sdk/apis";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
  useNavigate,
} from "zmp-ui";
import { AppProps } from "zmp-ui/app";

import PaymentSuccessModal from "@/components/common/payment-success-modal";
import AppHeader from "@/components/layout/app-header";
import BottomNav from "@/components/layout/bottom-nav";
import { extractDeepLinkParam, normalizeReferrerPhone } from "@/lib/deep-link";
import { parseVoucherCode, setPendingVoucherCode } from "@/lib/voucher";
import { routes } from "@/routes";
import { autoLoginAtom, loadCatalogAtom } from "@/state/atoms";
import { setStoredReferrerPhone } from "@/services/zalo-auth";

const PAYMENT_REDIRECT_PATH = "/order-success";

function safeGetRouteParams(): Record<string, unknown> | null {
  try {
    return getRouteParams() ?? null;
  } catch {
    return null;
  }
}

/** Detect deep link params:
 *  - ?imei=    → redirect to /activate (once per session)
 *  - ?voucher= → save pending code & redirect to /vouchers?claim=CODE (cold launch once + warm OpenApp)
 *  - ?ref=     → store referrer's phone for affiliate tracking (multi-source + warm reopen)
 */
function DeepLinkHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  // Guard one-shot ?imei= / ?voucher= redirects so Zalo's persistent URL query never bounces user back.
  const imeiHandled = useRef(false);
  const voucherHandled = useRef(false);

  const captureRefFrom = (openAppPath?: string | null) => {
    const rawRef =
      extractDeepLinkParam("ref", {
        openAppPath,
        routeParams: safeGetRouteParams(),
        search: location.search || window.location.search,
        hash: window.location.hash,
      }) ??
      extractDeepLinkParam("ref", {
        search: window.location.search,
      });

    const normalized = normalizeReferrerPhone(rawRef);
    if (normalized) {
      setStoredReferrerPhone(normalized);
      console.log("[deep-link] Referrer phone captured:", normalized);
    }
  };

  const redirectToVoucher = (rawVoucher: string | null) => {
    const normalized = parseVoucherCode(rawVoucher);
    if (!normalized) return;
    setPendingVoucherCode(normalized);
    navigate(`/vouchers?claim=${encodeURIComponent(normalized)}`, {
      replace: true,
    });
  };

  const captureVoucherFrom = (
    openAppPath?: string | null,
    openAppQuery?: Record<string, unknown> | null,
  ) => {
    redirectToVoucher(
      extractDeepLinkParam("voucher", {
        openAppPath,
        routeParams: openAppQuery ?? null,
      }),
    );
  };

  // Capture ?ref= on initial mount and whenever router search updates
  useEffect(() => {
    captureRefFrom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // Capture ?ref= and ?voucher= when MiniApp is re-opened from background via a Zalo link
  useEffect(() => {
    const onOpenApp = (data: any) => {
      const path = typeof data?.path === "string" ? data.path : null;
      const query =
        data?.query && typeof data.query === "object"
          ? (data.query as Record<string, unknown>)
          : null;
      captureRefFrom(path);
      captureVoucherFrom(path, query);
      if (path && /^\/?bio(?:\/|\?|$)/i.test(path)) {
        navigate("/bio", { replace: true });
      }
    };
    events.on(EventName.OpenApp, onOpenApp);
    return () => {
      events.off(EventName.OpenApp, onOpenApp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  // One-shot ?voucher= deep link redirect on cold launch
  useEffect(() => {
    if (voucherHandled.current) return;
    voucherHandled.current = true;

    redirectToVoucher(
      extractDeepLinkParam("voucher", {
        routeParams: safeGetRouteParams(),
        search: location.search || window.location.search,
        hash: window.location.hash,
      }),
    );
  }, [navigate, location.search]);

  // One-shot ?imei= deep link redirect
  useEffect(() => {
    if (imeiHandled.current) return;
    imeiHandled.current = true;

    const imeiParam = extractDeepLinkParam("imei", {
      routeParams: safeGetRouteParams(),
      search: location.search || window.location.search,
      hash: window.location.hash,
    });
    if (imeiParam) {
      navigate(`/activate?imei=${encodeURIComponent(imeiParam)}`, {
        replace: true,
      });
    }
  }, [navigate, location.search]);

  return null;
}

/**
 * Lắng nghe OpenApp từ Checkout SDK — khi user quay lại MiniApp từ trang
 * thanh toán bên ngoài (vd VNPay browser flow), Zalo bắn event với path khớp
 * Redirect Path đã khai báo. Ta navigate vào React Router để OrderRedirectPage
 * tiếp quản xác thực giao dịch.
 */
function PaymentRedirectListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (data: any) => {
      const path: string | undefined = data?.path;
      if (path && path.includes(PAYMENT_REDIRECT_PATH)) {
        navigate(path.startsWith("/") ? path : `/${path}`, { replace: true });
      }
    };
    events.on(EventName.OpenApp, handler);
    return () => { events.off(EventName.OpenApp, handler); };
  }, [navigate]);

  return null;
}

const Layout = () => {
  const loadCatalog = useSetAtom(loadCatalogAtom);
  const autoLogin = useSetAtom(autoLoginAtom);

  useEffect(() => {
    loadCatalog();
    autoLogin();
  }, [loadCatalog, autoLogin]);

  return (
    <App theme={getSystemInfo().zaloTheme as AppProps["theme"]}>
      <SnackbarProvider>
        <ZMPRouter>
          <div className="vt88-app-shell">
            <DeepLinkHandler />
            <PaymentRedirectListener />
            <AppHeader />
            <div className="vt88-routes-host">
              <AnimationRoutes>
                {routes.map((r) => (
                  <Route key={r.path} path={r.path} element={r.element} />
                ))}
              </AnimationRoutes>
            </div>
            <BottomNav />
            <PaymentSuccessModal />
          </div>
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
};

export default Layout;
