import { ArrowLeft2 } from "iconsax-react";
import { useAtomValue } from "jotai";
import { matchPath, useLocation } from "react-router-dom";
import { useNavigate } from "zmp-ui";

import { routes, type HeaderConfig } from "@/routes";
import { pageHeaderOverrideAtom } from "@/state/atoms";

const ZALO_ACTION_RESERVED = 96;
const HEADER_MIN_HEIGHT = 64;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

const matchHeader = (pathname: string): HeaderConfig | null => {
  for (const r of routes) {
    if (matchPath({ path: r.path, end: true }, pathname)) return r.header;
  }
  return null;
};

export default function AppHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const override = useAtomValue(pageHeaderOverrideAtom);

  const config = matchHeader(pathname);
  if (!config || config.variant === "none") return null;

  const showBack = config.back ?? true;
  const title = override.title ?? config.title;
  const right = override.right;
  const onBack = () => {
    if (config.backPath) {
      navigate(config.backPath, {
        replace: true,
        animate: true,
        direction: "backward",
      });
      return;
    }
    const historyIdx = typeof window !== "undefined" ? window.history.state?.idx : 0;
    if (typeof historyIdx === "number" && historyIdx > 0) {
      navigate(-1);
    } else {
      navigate(config.fallbackBackPath ?? "/", {
        replace: true,
        animate: true,
        direction: "backward",
      });
    }
  };

  if (config.variant === "transparent") {
    return (
      <header
        className="absolute top-0 inset-x-0 z-30 flex items-center justify-between pl-md pb-sm"
        style={{
          paddingTop: SAFE_TOP,
          paddingRight: `${ZALO_ACTION_RESERVED}px`,
        }}
      >
        {showBack ? (
          <button
            onClick={onBack}
            aria-label="Quay lại"
            className="w-10 h-10 rounded-full bg-surface/95 backdrop-blur border border-hairline-soft flex items-center justify-center text-ink shadow-float active:bg-surface-subtle"
          >
            <ArrowLeft2 size={20} variant="Linear" />
          </button>
        ) : (
          <div className="w-10 h-10" />
        )}
        {right ?? <div className="w-10 h-10" />}
      </header>
    );
  }

  const isBrand = config.variant === "brand";

  return (
    <header
      className={`relative shrink-0 z-30 ${
        isBrand
          ? "bg-brand-strong text-white"
          : "bg-surface text-ink border-b border-hairline-soft"
      }`}
      style={{ paddingTop: SAFE_TOP }}
    >
      <div
        className="flex items-center gap-xs"
        style={{
          minHeight: `${HEADER_MIN_HEIGHT}px`,
          paddingLeft: showBack ? "4px" : "16px",
          paddingRight: `${ZALO_ACTION_RESERVED}px`,
        }}
      >
        {showBack && (
          <button
            onClick={onBack}
            aria-label="Quay lại"
            className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors shrink-0 ${
              isBrand
                ? "text-white active:bg-white/15"
                : "text-ink active:bg-surface-subtle"
            }`}
          >
            <ArrowLeft2 size={22} variant="Linear" />
          </button>
        )}
        <div
          className={`flex-1 text-[17px] leading-[1.3] font-bold truncate ${
            isBrand ? "text-white" : "text-ink"
          }`}
        >
          {title}
        </div>
        {right}
      </div>
    </header>
  );
}
