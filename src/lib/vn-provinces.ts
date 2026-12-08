export interface VnDivisionOption {
  id: string;
  name: string;
  division_type?: string;
  codename?: string;
}

interface RawProvince {
  code: number;
  name: string;
  division_type?: string;
  codename?: string;
}

interface RawWard {
  code: number;
  name: string;
  division_type?: string;
  codename?: string;
  province_code?: number;
}

interface RawProvinceDetail extends RawProvince {
  wards?: RawWard[];
}

const API_BASE = "https://provinces.open-api.vn/api/v2";

/** Mã 5 thành phố trực thuộc trung ương lớn để gợi ý nhanh trên đầu danh sách. */
export const POPULAR_PROVINCE_CODES = ["1", "79", "48", "31", "92"] as const;

let provincesCache: VnDivisionOption[] | null = null;
let provincesInFlight: Promise<VnDivisionOption[]> | null = null;
const wardsCache = new Map<string, VnDivisionOption[]>();
const wardsInFlight = new Map<string, Promise<VnDivisionOption[]>>();

/** Chuẩn hóa chuỗi tiếng Việt (bỏ dấu, chữ thường) để tìm kiếm linh hoạt. */
export function normalizeVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

/** Rút gọn tên tỉnh/thành để hiển thị gọn trên chip gợi ý nhanh. */
export function shortProvinceLabel(name: string): string {
  return name
    .replace(/^Thành phố\s+/i, "")
    .replace(/^Tỉnh\s+/i, "")
    .trim();
}

export async function fetchVnProvinces(): Promise<VnDivisionOption[]> {
  if (provincesCache) return provincesCache;
  if (provincesInFlight) return provincesInFlight;

  provincesInFlight = fetch(`${API_BASE}/p/`)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Không tải được danh sách tỉnh/thành (${res.status})`);
      const rows: RawProvince[] = await res.json();
      const mapped = rows.map((p) => ({
        id: String(p.code),
        name: p.name,
        division_type: p.division_type,
        codename: p.codename,
      }));
      provincesCache = mapped;
      return mapped;
    })
    .finally(() => {
      provincesInFlight = null;
    });

  return provincesInFlight;
}

export async function fetchVnWardsByProvince(
  provinceCode: string,
): Promise<VnDivisionOption[]> {
  const code = String(provinceCode).trim();
  if (!code) return [];

  const cached = wardsCache.get(code);
  if (cached) return cached;

  const existing = wardsInFlight.get(code);
  if (existing) return existing;

  const req = fetch(`${API_BASE}/p/${encodeURIComponent(code)}?depth=2`)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Không tải được danh sách phường/xã (${res.status})`);
      const detail: RawProvinceDetail = await res.json();
      const mapped = (detail.wards ?? []).map((w) => ({
        id: String(w.code),
        name: w.name,
        division_type: w.division_type,
        codename: w.codename,
      }));
      wardsCache.set(code, mapped);
      return mapped;
    })
    .finally(() => {
      wardsInFlight.delete(code);
    });

  wardsInFlight.set(code, req);
  return req;
}
