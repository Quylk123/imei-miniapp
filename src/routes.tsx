import type { ReactNode } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";

import HomePage from "@/pages/index";
import AccountPage from "@/pages/account";
import AuthPage from "@/pages/auth";
import CartPage from "@/pages/cart";
import CheckoutPage from "@/pages/checkout";
import MyImeiPage from "@/pages/my-imei";
import ImeiCheckoutPage from "@/pages/my-imei/checkout";
import ImeiDetailPage from "@/pages/my-imei/detail";
import OrdersPage from "@/pages/orders";
import OrderDetailPage from "@/pages/orders/detail";
import OrderRedirectPage from "@/pages/orders/redirect";
import OrderSuccessPage from "@/pages/orders/success";
import ProductDetailPage from "@/pages/products/detail";
import ScanPage from "@/pages/scan";
import ActivatePage from "@/pages/activate";
import RenewCheckoutPage from "@/pages/renew/checkout";
import SelectProductPage from "@/pages/select-product";
import ShippingAddressPage from "@/pages/shipping-address";
import AffiliatePage from "@/pages/affiliate";
import HelpPage from "@/pages/help";
import HelpVideosPage from "@/pages/help/videos";
import AboutPage from "@/pages/about";
import PrivacyPage from "@/pages/privacy";
import TermsPage from "@/pages/terms";
import VouchersPage from "@/pages/vouchers";
import BioPage from "@/pages/bio";

export type HeaderVariant = "none" | "default" | "transparent" | "brand";

export interface HeaderConfig {
  variant: HeaderVariant;
  title?: string;
  back?: boolean;
  /** Nếu set, nút back sẽ navigate về path này (replace) thay vì navigate(-1) */
  backPath?: string;
  /** Path dự phòng khi không có history để lùi (vd mở thẳng deep link / reload) */
  fallbackBackPath?: string;
}

export interface RouteDef {
  path: string;
  element: ReactNode;
  header: HeaderConfig;
}

function LegacyPackagesRedirect() {
  const { imeiId } = useParams<{ imeiId: string }>();
  return <Navigate to={imeiId ? `/my-imei/${imeiId}/checkout` : "/my-imei"} replace />;
}

function LegacyRenewRedirect() {
  const { imeiId } = useParams<{ imeiId: string }>();
  const { search } = useLocation();
  return <Navigate to={imeiId ? `/renew/${imeiId}/checkout${search}` : "/"} replace />;
}

export const routes: RouteDef[] = [
  // Tab pages — không dùng AppHeader, mỗi tab tự render <PageHero> riêng
  // (greeting / search / filter…) để tận dụng full design language Airbnb.
  { path: "/", element: <HomePage />, header: { variant: "none" } },
  { path: "/my-imei", element: <MyImeiPage />, header: { variant: "none" } },
  { path: "/cart", element: <CartPage />, header: { variant: "none" } },
  { path: "/orders", element: <OrdersPage />, header: { variant: "none" } },
  { path: "/account", element: <AccountPage />, header: { variant: "none" } },

  // Full-screen / no chrome
  { path: "/auth", element: <AuthPage />, header: { variant: "none" } },
  { path: "/scan", element: <ScanPage />, header: { variant: "none" } },
  { path: "/activate", element: <ActivatePage />, header: { variant: "none" } },
  { path: "/select-product", element: <SelectProductPage />, header: { variant: "none" } },
  { path: "/orders/:orderId/success", element: <OrderSuccessPage />, header: { variant: "none" } },
  { path: "/order-success", element: <OrderRedirectPage />, header: { variant: "none" } },

  // Chi tiết sản phẩm — header chuẩn VT88 với nút back
  { path: "/products/:id", element: <ProductDetailPage />, header: { variant: "default", title: "Sản phẩm", back: true } },

  // Flow pages — sticky header với back + title
  { path: "/checkout", element: <CheckoutPage />, header: { variant: "default", title: "Thanh toán" } },
  { path: "/shipping-address", element: <ShippingAddressPage />, header: { variant: "default", title: "Nhận hàng", back: true } },
  { path: "/my-imei/:imeiId", element: <ImeiDetailPage />, header: { variant: "default", title: "Chi tiết SIM", backPath: "/my-imei" } },
  { path: "/my-imei/:imeiId/packages", element: <LegacyPackagesRedirect />, header: { variant: "none" } },
  { path: "/my-imei/:imeiId/checkout", element: <ImeiCheckoutPage />, header: { variant: "default", title: "Xác nhận thanh toán" } },
  { path: "/renew/:imeiId", element: <LegacyRenewRedirect />, header: { variant: "none" } },
  { path: "/renew/:imeiId/checkout", element: <RenewCheckoutPage />, header: { variant: "default", title: "Xác nhận thanh toán" } },
  { path: "/orders/:orderId", element: <OrderDetailPage />, header: { variant: "default", title: "Chi tiết đơn hàng" } },
  { path: "/vouchers", element: <VouchersPage />, header: { variant: "default", title: "Ví voucher", back: true, fallbackBackPath: "/account" } },
  { path: "/affiliate", element: <AffiliatePage />, header: { variant: "brand", title: "Chương trình giới thiệu", back: true, fallbackBackPath: "/account" } },
  { path: "/affiliate/referrals", element: <AffiliatePage view="referrals" />, header: { variant: "default", title: "Danh sách giới thiệu", fallbackBackPath: "/affiliate" } },
  { path: "/affiliate/commissions", element: <AffiliatePage view="commissions" />, header: { variant: "default", title: "Lịch sử ghi nhận", fallbackBackPath: "/affiliate" } },
  { path: "/help", element: <HelpPage />, header: { variant: "default", title: "Trợ giúp", back: true } },
  { path: "/help/videos", element: <HelpVideosPage />, header: { variant: "default", title: "Video hướng dẫn", back: true } },
  { path: "/about", element: <AboutPage />, header: { variant: "default", title: "Về chúng tôi", back: true } },
  { path: "/privacy", element: <PrivacyPage />, header: { variant: "default", title: "Chính sách bảo mật", back: true } },
  { path: "/terms", element: <TermsPage />, header: { variant: "default", title: "Điều khoản sử dụng", back: true } },

  // Hidden profile bio route (link-only access)
  { path: "/bio", element: <BioPage />, header: { variant: "none" } },
];
