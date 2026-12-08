import type { CartItem, VoucherEvaluation, WalletVoucher } from "../types";

export const PENDING_VOUCHER_STORAGE_KEY = "vt88_pending_voucher_code";
export const VOUCHER_CODE_PATTERN = /^[A-Z0-9_-]{3,32}$/;

const vndFormatter = new Intl.NumberFormat("vi-VN");

function formatMoney(amount: number): string {
  return `${vndFormatter.format(Math.max(0, Math.round(amount)))}đ`;
}

function formatDateDDMMYYYY(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Chuẩn hóa mã voucher: bỏ khoảng trắng 2 đầu và chuyển in hoa. */
export function normalizeVoucherCode(raw: string): string {
  return typeof raw === "string" ? raw.trim().toUpperCase() : "";
}

/** Trả về mã voucher đã chuẩn hóa nếu khớp định dạng A-Z0-9_- (3-32 ký tự), ngược lại null. */
export function parseVoucherCode(raw?: string | null): string | null {
  if (!raw) return null;
  const normalized = normalizeVoucherCode(raw);
  return VOUCHER_CODE_PATTERN.test(normalized) ? normalized : null;
}

function extractQueryVoucherParam(search: string): string | null {
  const qIdx = search.indexOf("?");
  const query = qIdx >= 0 ? search.slice(qIdx + 1) : search;
  if (!query) return null;
  const params = new URLSearchParams(query);
  for (const [key, value] of params.entries()) {
    const lower = key.toLowerCase();
    if (lower === "voucher" || lower === "claim") {
      const parsed = parseVoucherCode(value);
      if (parsed) return parsed;
    }
  }
  return null;
}

/**
 * Tách mã voucher từ nội dung mã QR.
 * - Mặc định chỉ nhận URL chứa `?voucher=` hoặc `?claim=` để không nhầm với mã IMEI thuần.
 * - Khi `allowPlainCode: true` (dùng trong màn Ví voucher), chấp nhận thêm mã chữ thuần hợp lệ.
 */
export function extractVoucherCodeFromQR(
  qrContent: string,
  options?: { allowPlainCode?: boolean },
): string | null {
  if (typeof qrContent !== "string") return null;
  const trimmed = qrContent.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const fromSearch = extractQueryVoucherParam(url.search);
    if (fromSearch) return fromSearch;
    if (url.hash && url.hash.includes("?")) {
      const fromHash = extractQueryVoucherParam(url.hash);
      if (fromHash) return fromHash;
    }
    return null;
  } catch {
    // Not an absolute URL — check relative/hash query string before plain code fallback.
  }

  if (trimmed.includes("?")) {
    const fromRelative = extractQueryVoucherParam(trimmed);
    if (fromRelative) return fromRelative;
    return null;
  }

  if (options?.allowPlainCode && !trimmed.includes("://") && !trimmed.includes("/")) {
    return parseVoucherCode(trimmed);
  }

  return null;
}

/**
 * Đánh giá điều kiện áp dụng và số tiền giảm của 1 voucher với giỏ hàng hiện tại.
 * Giảm giá chỉ tính trên tiền hàng (không giảm phí vận chuyển) và không vượt quá phần hàng hợp lệ.
 */
export function evaluateVoucherForCart(
  voucher: WalletVoucher,
  cart: CartItem[],
  now: Date = new Date(),
): VoucherEvaluation {
  if (voucher.status === "used") {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "used",
      reason: "Voucher đã được sử dụng",
    };
  }

  if (voucher.status === "reserved") {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "reserved",
      reason: "Voucher đang giữ chỗ cho đơn hàng khác",
    };
  }

  if (!voucher.is_active) {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "ineligible",
      reason: "Voucher hiện tạm dừng",
    };
  }

  const nowMs = now.getTime();

  if (voucher.expires_at) {
    const expiresMs = new Date(voucher.expires_at).getTime();
    if (!Number.isNaN(expiresMs) && expiresMs <= nowMs) {
      return {
        eligible: false,
        discountAmount: 0,
        statusTag: "expired",
        reason: "Voucher đã hết hạn",
      };
    }
  }

  if (
    voucher.is_quota_exhausted ||
    (voucher.max_uses != null && voucher.used_count >= voucher.max_uses)
  ) {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "exhausted",
      reason: "Voucher đã hết lượt sử dụng",
    };
  }

  if (voucher.starts_at) {
    const startsMs = new Date(voucher.starts_at).getTime();
    if (!Number.isNaN(startsMs) && startsMs > nowMs) {
      return {
        eligible: false,
        discountAmount: 0,
        statusTag: "upcoming",
        reason: `Áp dụng từ ${formatDateDDMMYYYY(voucher.starts_at)}`,
      };
    }
  }

  let eligibleBase = 0;
  if (voucher.scope === "product") {
    eligibleBase = cart
      .filter((item) => item.product_id === voucher.product_id)
      .reduce(
        (sum, item) =>
          sum + Math.max(0, Number(item.unit_price) || 0) * Math.max(0, Number(item.quantity) || 0),
        0,
      );
    if (eligibleBase <= 0) {
      return {
        eligible: false,
        discountAmount: 0,
        statusTag: "ineligible",
        reason: `Chỉ áp dụng cho ${voucher.product_name ?? "sản phẩm chỉ định"}`,
      };
    }
  } else {
    eligibleBase = cart.reduce(
      (sum, item) =>
        sum + Math.max(0, Number(item.unit_price) || 0) * Math.max(0, Number(item.quantity) || 0),
      0,
    );
  }

  const minOrderAmount = Math.max(0, Number(voucher.min_order_amount) || 0);
  if (eligibleBase < minOrderAmount) {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "ineligible",
      reason: `Đơn tối thiểu ${formatMoney(minOrderAmount)}`,
    };
  }

  if (eligibleBase <= 0) {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "ineligible",
      reason: "Giỏ hàng chưa có sản phẩm",
    };
  }

  const roundedBase = Math.round(eligibleBase);
  let discountAmount = 0;

  if (voucher.discount_type === "fixed") {
    discountAmount = Math.min(Math.round(Number(voucher.discount_value) || 0), roundedBase);
  } else {
    const rawPercent = Math.round(
      (eligibleBase * (Number(voucher.discount_value) || 0)) / 100,
    );
    const maxCap =
      voucher.max_discount != null && voucher.max_discount > 0
        ? Math.round(Number(voucher.max_discount))
        : roundedBase;
    discountAmount = Math.min(rawPercent, maxCap, roundedBase);
  }

  discountAmount = Math.max(0, discountAmount);

  if (discountAmount <= 0) {
    return {
      eligible: false,
      discountAmount: 0,
      statusTag: "ineligible",
      reason: "Không đủ điều kiện áp dụng",
    };
  }

  return {
    eligible: true,
    discountAmount,
    statusTag: "ready",
  };
}

/** Chọn voucher khả dụng mang lại số tiền giảm cao nhất cho giỏ hàng hiện tại. */
export function selectBestVoucher(
  vouchers: WalletVoucher[],
  cart: CartItem[],
  now: Date = new Date(),
): { voucher: WalletVoucher; discountAmount: number } | null {
  let best: { voucher: WalletVoucher; discountAmount: number } | null = null;
  for (const voucher of vouchers) {
    const evaluation = evaluateVoucherForCart(voucher, cart, now);
    if (!evaluation.eligible || evaluation.discountAmount <= 0) continue;
    if (!best || evaluation.discountAmount > best.discountAmount) {
      best = { voucher, discountAmount: evaluation.discountAmount };
    }
  }
  return best;
}

/** Định dạng mức ưu đãi hiển thị trên thẻ voucher. */
export function formatVoucherBenefit(
  v: Pick<WalletVoucher, "discount_type" | "discount_value" | "max_discount">,
): string {
  if (v.discount_type === "fixed") {
    return `Giảm ${formatMoney(v.discount_value)}`;
  }
  const pct = Math.round(Number(v.discount_value) || 0);
  if (v.max_discount != null && v.max_discount > 0) {
    return `Giảm ${pct}% (tối đa ${formatMoney(v.max_discount)})`;
  }
  return `Giảm ${pct}%`;
}

/** Định dạng điều kiện áp dụng hiển thị trên thẻ voucher. */
export function formatVoucherCondition(v: WalletVoucher): string {
  const scopeText =
    v.scope === "product"
      ? `Áp dụng cho ${v.product_name ?? "sản phẩm chỉ định"}`
      : "Áp dụng toàn cửa hàng";
  if (v.min_order_amount > 0) {
    return `${scopeText} · Đơn tối thiểu ${formatMoney(v.min_order_amount)}`;
  }
  return scopeText;
}

function getSafeSessionStorage(): Storage | null {
  try {
    if (typeof sessionStorage === "undefined" || sessionStorage === null) {
      return null;
    }
    return sessionStorage;
  } catch {
    return null;
  }
}

export function setPendingVoucherCode(code: string): void {
  const storage = getSafeSessionStorage();
  if (!storage) return;
  const normalized = normalizeVoucherCode(code);
  if (!normalized) return;
  try {
    storage.setItem(PENDING_VOUCHER_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage restrictions in WebView
  }
}

export function getPendingVoucherCode(): string | null {
  const storage = getSafeSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(PENDING_VOUCHER_STORAGE_KEY);
    if (!raw) return null;
    const normalized = normalizeVoucherCode(raw);
    return normalized || null;
  } catch {
    return null;
  }
}

export function clearPendingVoucherCode(): void {
  const storage = getSafeSessionStorage();
  if (!storage) return;
  try {
    storage.removeItem(PENDING_VOUCHER_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions in WebView
  }
}
