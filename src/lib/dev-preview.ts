import type {
  AffiliateCommission,
  AffiliateStats,
  Customer,
  IMEI,
  Order,
  Package,
  Product,
  Referral,
  TutorialVideo,
} from "@/types";
import type { MyTransferRequest } from "@/data/supabase";

const DEV_PREVIEW_STORAGE_KEY = "vt88_dev_preview";

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

export function isDevPreviewEnabled(): boolean {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  try {
    const param = new URLSearchParams(window.location.search).get("preview");
    if (param === "1" || param === "true") {
      window.sessionStorage.setItem(DEV_PREVIEW_STORAGE_KEY, "1");
      return true;
    }
    if (param === "0" || param === "false") {
      window.sessionStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
      return false;
    }
    return window.sessionStorage.getItem(DEV_PREVIEW_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearDevPreview(): void {
  if (!import.meta.env.DEV || typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}

export function getDevPreviewCustomer(): Customer {
  return {
    id: "dev-preview-customer",
    phone: "0988123456",
    name: "Nguyễn Minh Anh",
    zalo_name: "Minh Anh",
    avatar_url: undefined,
    imei_ids: [
      "dev-imei-1",
      "dev-imei-2",
      "dev-imei-3",
      "dev-imei-4",
    ],
  };
}

export function getDevPreviewImeis(
  packages: Package[],
  products: Product[],
): IMEI[] {
  const renewalPkgs = packages.filter((p) => p.type === "renewal" || p.type === "fixed_expiry");
  const primaryPkg = renewalPkgs[0] ?? packages[0];
  const secondaryPkg = renewalPkgs[1] ?? packages[1] ?? primaryPkg;
  const trialPkg = packages.find((p) => p.type === "trial") ?? primaryPkg;
  const eligibleIds = packages.map((p) => p.id);

  const primaryProduct = products[0];
  const secondaryProduct = products[1] ?? primaryProduct;

  return [
    {
      id: "dev-imei-1",
      imei_number: "89840200011758451411",
      customer_id: "dev-preview-customer",
      status: "activated",
      package_ids: eligibleIds.length > 0 ? eligibleIds : primaryPkg ? [primaryPkg.id] : [],
      active_package_id: primaryPkg?.id,
      active_package_name: primaryPkg?.name ?? "Vinaphone A0 — 12 tháng",
      activation_date: daysFromNowIso(-185),
      expiry_date: daysFromNowIso(180),
      linked_at: daysFromNowIso(-185),
      created_at: daysFromNowIso(-190),
      package_history: primaryPkg
        ? [{ package_id: primaryPkg.id, started_at: daysFromNowIso(-185) }]
        : undefined,
      product_id: primaryProduct?.id,
      product_name: primaryProduct?.name ?? "Camera EZVIZ S10 2K Gọi Video",
      product_image: primaryProduct?.image_url,
      customer_note: "Camera cổng chính",
    },
    {
      id: "dev-imei-2",
      imei_number: "89840200011758160104",
      customer_id: "dev-preview-customer",
      status: "activated",
      package_ids: eligibleIds.length > 0 ? eligibleIds : secondaryPkg ? [secondaryPkg.id] : [],
      active_package_id: secondaryPkg?.id,
      active_package_name: secondaryPkg?.name ?? "Vinaphone A30 — 12 tháng",
      activation_date: daysFromNowIso(-353),
      expiry_date: daysFromNowIso(12),
      linked_at: daysFromNowIso(-353),
      created_at: daysFromNowIso(-355),
      package_history: secondaryPkg
        ? [{ package_id: secondaryPkg.id, started_at: daysFromNowIso(-353) }]
        : undefined,
      product_id: secondaryProduct?.id,
      product_name: secondaryProduct?.name ?? "Định vị GPS 4G",
      product_image: secondaryProduct?.image_url,
      customer_note: "Định vị xe máy",
    },
    {
      id: "dev-imei-3",
      imei_number: "89840200011822436455",
      customer_id: "dev-preview-customer",
      status: "locked",
      package_ids: eligibleIds.length > 0 ? eligibleIds : primaryPkg ? [primaryPkg.id] : [],
      active_package_id: trialPkg?.id ?? primaryPkg?.id,
      active_package_name: trialPkg?.name ?? "Vinaphone A0 — 12 tháng miễn phí",
      activation_date: daysFromNowIso(-100),
      expiry_date: daysFromNowIso(-10),
      linked_at: daysFromNowIso(-100),
      created_at: daysFromNowIso(-105),
      product_id: primaryProduct?.id,
      product_name: primaryProduct?.name ?? "Loa thông báo chuyển khoản",
      product_image: primaryProduct?.image_url,
      customer_note: "Loa quầy thu ngân",
    },
    {
      id: "dev-imei-4",
      imei_number: "89840200011822435505",
      customer_id: "dev-preview-customer",
      status: "pending_activation",
      package_ids: eligibleIds.length > 0 ? eligibleIds : primaryPkg ? [primaryPkg.id] : [],
      linked_at: daysFromNowIso(-3),
      created_at: daysFromNowIso(-3),
      product_id: secondaryProduct?.id,
      product_name: secondaryProduct?.name ?? "Router Wi-Fi 4G",
      product_image: secondaryProduct?.image_url,
    },
  ];
}

export function getDevPreviewOrders(products: Product[]): Order[] {
  const firstProd = products[0];
  const secondProd = products[1] ?? firstProd;

  return [
    {
      id: 10482,
      kind: "imei",
      customer_id: "dev-preview-customer",
      items: [
        {
          id: "dev-oi-1",
          imei_id: "dev-imei-1",
          package_id: "dev-pkg-1",
          name: "Gia hạn Vinaphone A0 — 12 tháng (89840200011758451411)",
          unit_price: 360000,
          quantity: 1,
          subtotal: 360000,
        },
      ],
      subtotal: 360000,
      shipping_fee: 0,
      discount: 0,
      total: 360000,
      payment_method: "checkout_sdk",
      payment_status: "paid",
      status: "activated",
      created_at: daysFromNowIso(-2),
      paid_at: daysFromNowIso(-2),
      updated_at: daysFromNowIso(-2),
    },
    {
      id: 10479,
      kind: "physical",
      customer_id: "dev-preview-customer",
      items: [
        {
          id: "dev-oi-2",
          product_id: firstProd?.id ?? "dev-prod-1",
          name: firstProd?.name ?? "Camera EZVIZ S10 2K Gọi Video",
          thumbnail: firstProd?.image_url,
          unit_price: firstProd?.price ?? 890000,
          quantity: 1,
          subtotal: firstProd?.price ?? 890000,
        },
      ],
      subtotal: firstProd?.price ?? 890000,
      shipping_fee: 30000,
      discount: 0,
      total: (firstProd?.price ?? 890000) + 30000,
      payment_method: "cod",
      payment_status: "unpaid",
      status: "shipping",
      shipping: {
        full_name: "Nguyễn Minh Anh",
        phone_number: "0988123456",
        address: "88 Nguyễn Trãi",
        ward: "Phường Thượng Đình",
        district: "Quận Thanh Xuân",
        province: "Thành phố Hà Nội",
        full_address: "88 Nguyễn Trãi, Phường Thượng Đình, Quận Thanh Xuân, Thành phố Hà Nội",
      },
      created_at: daysFromNowIso(-1),
      paid_at: null,
      updated_at: daysFromNowIso(-1),
    },
    {
      id: 10461,
      kind: "physical",
      customer_id: "dev-preview-customer",
      items: [
        {
          id: "dev-oi-3",
          product_id: secondProd?.id ?? "dev-prod-2",
          name: secondProd?.name ?? "Bộ phát Wi-Fi 4G Viễn Thông 88",
          thumbnail: secondProd?.image_url,
          unit_price: secondProd?.price ?? 650000,
          quantity: 2,
          subtotal: (secondProd?.price ?? 650000) * 2,
        },
      ],
      subtotal: (secondProd?.price ?? 650000) * 2,
      shipping_fee: 0,
      discount: 0,
      total: (secondProd?.price ?? 650000) * 2,
      payment_method: "checkout_sdk",
      payment_status: "paid",
      status: "delivered",
      shipping: {
        full_name: "Nguyễn Minh Anh",
        phone_number: "0988123456",
        address: "88 Nguyễn Trãi",
        ward: "Phường Thượng Đình",
        district: "Quận Thanh Xuân",
        province: "Thành phố Hà Nội",
        full_address: "88 Nguyễn Trãi, Phường Thượng Đình, Quận Thanh Xuân, Thành phố Hà Nội",
      },
      created_at: daysFromNowIso(-14),
      paid_at: daysFromNowIso(-14),
      updated_at: daysFromNowIso(-10),
    },
  ];
}

export function getDevPreviewTransferRequests(): MyTransferRequest[] {
  return [
    {
      id: "dev-tr-1",
      imei_id: "dev-imei-transfer",
      imei_number: "89840200011822434112",
      status: "pending",
      request_note: "Khách cũ bàn giao lại thiết bị camera",
      review_note: null,
      created_at: daysFromNowIso(-1),
      reviewed_at: null,
    },
  ];
}

export function getDevPreviewAffiliateData(): {
  stats: AffiliateStats;
  referees: Referral[];
} {
  return {
    stats: {
      total_approved: 650000,
      total_pending: 150000,
      total_withdrawn: 200000,
      balance: 450000,
      total_referees: 6,
      referrer: {
        name: "Trần Quốc Bảo",
      },
    },
    referees: [
      {
        id: "dev-ref-1",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-1",
        created_at: daysFromNowIso(-1),
        referee_name: "Lê Hoàng Nam",
        has_ordered: true,
      },
      {
        id: "dev-ref-2",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-2",
        created_at: daysFromNowIso(-3),
        referee_name: "Phạm Thu Hà",
        has_ordered: true,
      },
      {
        id: "dev-ref-3",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-3",
        created_at: daysFromNowIso(-5),
        referee_name: "Nguyễn Đức Minh",
        has_ordered: true,
      },
      {
        id: "dev-ref-4",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-4",
        created_at: daysFromNowIso(-8),
        referee_name: "Vũ Ngọc Lan",
        has_ordered: false,
      },
      {
        id: "dev-ref-5",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-5",
        created_at: daysFromNowIso(-12),
        referee_name: "Đặng Hữu Tùng",
        has_ordered: true,
      },
      {
        id: "dev-ref-6",
        referrer_id: "dev-preview-customer",
        referee_id: "dev-referee-6",
        created_at: daysFromNowIso(-18),
        referee_name: "Hoàng Gia Huy",
        has_ordered: false,
      },
    ],
  };
}

export function getDevPreviewCommissions(): AffiliateCommission[] {
  return [
    {
      id: "dev-comm-1",
      order_id: 10485,
      product_name: "Camera EZVIZ S10 2K Gọi Video Thông Minh",
      referee_name: "Lê Hoàng Nam",
      commission_rate: 15,
      item_subtotal: 600000,
      total_commission: 90000,
      status: "pending",
      created_at: daysFromNowIso(-1),
    },
    {
      id: "dev-comm-2",
      order_id: 10479,
      product_name: "Camera ngoài trời 4G năng lượng mặt trời",
      referee_name: "Phạm Thu Hà",
      commission_rate: 10,
      item_subtotal: 600000,
      total_commission: 60000,
      status: "pending",
      created_at: daysFromNowIso(-2),
    },
    {
      id: "dev-comm-3",
      order_id: 10461,
      product_name: "Camera EZVIZ S10 2K Gọi Video Thông Minh",
      referee_name: "Lê Hoàng Nam",
      commission_rate: 15,
      item_subtotal: 990000,
      total_commission: 148500,
      status: "approved",
      created_at: daysFromNowIso(-6),
      approved_at: daysFromNowIso(-4),
    },
    {
      id: "dev-comm-4",
      order_id: 10452,
      product_name: "Camera ngoài trời dùng sim 4G 2 ống kính",
      referee_name: "Nguyễn Đức Minh",
      commission_rate: 10,
      item_subtotal: 1300000,
      total_commission: 130000,
      status: "approved",
      created_at: daysFromNowIso(-10),
      approved_at: daysFromNowIso(-8),
    },
    {
      id: "dev-comm-5",
      order_id: 10438,
      product_name: "Bộ phát Wi-Fi 4G Viễn Thông 88",
      referee_name: "Đặng Hữu Tùng",
      commission_rate: 15,
      item_subtotal: 1476667,
      total_commission: 221500,
      status: "approved",
      created_at: daysFromNowIso(-15),
      approved_at: daysFromNowIso(-12),
    },
    {
      id: "dev-comm-6",
      order_id: 10420,
      product_name: "Định vị GPS 4G theo dõi từ xa",
      referee_name: "Phạm Thu Hà",
      commission_rate: 15,
      item_subtotal: 1000000,
      total_commission: 150000,
      status: "approved",
      created_at: daysFromNowIso(-22),
      approved_at: daysFromNowIso(-18),
    },
  ];
}

export function getDevPreviewTutorialVideos(): TutorialVideo[] {
  return [
    {
      id: "dev-vid-1",
      title: "Hướng dẫn quét QR liên kết & kích hoạt SIM Viễn Thông 88",
      description: "Các bước kiểm tra mã SIM trên thiết bị và kích hoạt gói cước lần đầu chỉ trong 1 phút.",
      category: "SIM và gói cước",
      video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      is_featured: true,
      sort_order: 1,
    },
    {
      id: "dev-vid-2",
      title: "Cách gia hạn gói cước qua Zalo Checkout nhanh chóng",
      description: "Xem lại danh sách SIM sắp hết hạn và chọn gói gia hạn phù hợp cho Camera hoặc GPS.",
      category: "SIM và gói cước",
      video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      is_featured: false,
      sort_order: 2,
    },
    {
      id: "dev-vid-3",
      title: "Theo dõi đơn hàng & chia sẻ link giới thiệu nhận hoa hồng",
      description: "Hướng dẫn tra cứu trạng thái giao hàng và tạo mã QR giới thiệu bạn bè.",
      category: "Quản lý SIM và đơn hàng",
      video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      is_featured: false,
      sort_order: 3,
    },
  ];
}
