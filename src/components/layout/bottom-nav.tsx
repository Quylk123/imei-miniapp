import { useAtomValue } from "jotai";
import {
  Bag2,
  Home2,
  Receipt2,
  Simcard1,
  User,
  type Icon,
} from "iconsax-react";
import { useLocation, useNavigate } from "react-router-dom";

import { cartCountAtom, customerAtom } from "@/state/atoms";

interface Tab {
  key: string;
  label: string;
  icon: Icon;
  path: string;
  auth?: boolean;
}

const tabs: Tab[] = [
  { key: "home", label: "Trang chủ", icon: Home2, path: "/" },
  { key: "imei", label: "SIM của tôi", icon: Simcard1, path: "/my-imei", auth: true },
  { key: "cart", label: "Giỏ hàng", icon: Bag2, path: "/cart" },
  { key: "orders", label: "Đơn hàng", icon: Receipt2, path: "/orders", auth: true },
  { key: "account", label: "Tài khoản", icon: User, path: "/account" },
];

const matchTab = (pathname: string): string => {
  if (pathname === "/") return "home";
  if (pathname === "/my-imei") return "imei";
  if (pathname === "/cart") return "cart";
  if (pathname === "/orders") return "orders";
  if (pathname === "/account") return "account";
  return "";
};

const isTabRoute = (pathname: string) =>
  ["/", "/my-imei", "/cart", "/orders", "/account"].includes(pathname);

export default function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const customer = useAtomValue(customerAtom);
  const cartCount = useAtomValue(cartCountAtom);

  const active = matchTab(pathname);

  if (!isTabRoute(pathname)) return null;

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-hairline-soft pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="Điều hướng chính"
    >
      <ul className="flex items-stretch h-[64px]">
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          const TabIcon = tab.icon;
          const onTap = () => {
            if (tab.auth && !customer) {
              navigate("/auth", {
                state: {
                  redirectTo: tab.path,
                  reason: `Đăng nhập để xem ${tab.label.toLowerCase()} của bạn.`,
                },
              });
              return;
            }
            navigate(tab.path);
          };
          return (
            <li key={tab.key} className="flex-1">
              <button
                onClick={onTap}
                aria-current={isActive ? "page" : undefined}
                className={`w-full h-full flex flex-col items-center justify-center gap-[3px] transition-colors ${
                  isActive ? "text-brand" : "text-muted"
                }`}
              >
                <span
                  className={`relative w-14 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isActive ? "bg-brand-soft" : "bg-transparent"
                  }`}
                >
                  <TabIcon size={20} variant="Linear" />
                  {tab.key === "cart" && cartCount > 0 && (
                    <span className="absolute top-0.5 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[10px] leading-4 text-center font-bold">
                      {cartCount > 9 ? "9+" : cartCount}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[11px] leading-[1.2] ${
                    isActive ? "font-semibold text-brand" : "font-medium text-muted"
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
