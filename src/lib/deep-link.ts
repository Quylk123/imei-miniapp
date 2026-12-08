export interface DeepLinkSources {
  /** Path từ sự kiện EventName.OpenApp (vd "/help/videos?ref=0365661559") */
  openAppPath?: string | null;
  /** Kết quả từ zmp-sdk getRouteParams() */
  routeParams?: Record<string, unknown> | null;
  /** Query string từ window.location.search hoặc router location.search */
  search?: string | null;
  /** Hash string từ window.location.hash (phòng trường hợp #/path?ref=...) */
  hash?: string | null;
}

/**
 * Chuẩn hóa số điện thoại người giới thiệu từ query `?ref=`:
 * - Bỏ khoảng trắng, dấu gạch, dấu chấm
 * - Đổi `+84xxxxxxxxx` hoặc `84xxxxxxxxx` (11 số) về `0xxxxxxxxx`
 * - Chỉ chấp nhận đúng 10 chữ số bắt đầu bằng `0`
 */
export function normalizeReferrerPhone(raw?: string | null): string | null {
  if (!raw) return null;
  let cleaned = raw.trim().replace(/[\s.-]+/g, "");
  if (cleaned.startsWith("+84")) {
    cleaned = `0${cleaned.slice(3)}`;
  } else if (cleaned.startsWith("84") && cleaned.length === 11) {
    cleaned = `0${cleaned.slice(2)}`;
  }
  return /^0\d{9}$/.test(cleaned) ? cleaned : null;
}

function readFromQueryString(query: string | null | undefined, key: string): string | null {
  if (!query) return null;
  const qIndex = query.indexOf("?");
  const raw = qIndex >= 0 ? query.slice(qIndex + 1) : query;
  if (!raw) return null;
  const val = new URLSearchParams(raw).get(key);
  return val && val.trim() ? val.trim() : null;
}

/**
 * Trích xuất tham số query từ nhiều nguồn theo thứ tự ưu tiên để đảm bảo
 * hoạt động ổn định trên mọi phiên bản Zalo iOS/Android & cả lúc mở lại từ nền.
 */
export function extractDeepLinkParam(key: string, sources: DeepLinkSources): string | null {
  if (sources.openAppPath) {
    const fromOpenApp = readFromQueryString(sources.openAppPath, key);
    if (fromOpenApp) return fromOpenApp;
  }

  const fromRouteParams = sources.routeParams?.[key];
  if (typeof fromRouteParams === "string" && fromRouteParams.trim()) {
    return fromRouteParams.trim();
  }

  const fromSearch = readFromQueryString(sources.search, key);
  if (fromSearch) return fromSearch;

  if (sources.hash && sources.hash.includes("?")) {
    const fromHash = readFromQueryString(sources.hash, key);
    if (fromHash) return fromHash;
  }

  return null;
}
