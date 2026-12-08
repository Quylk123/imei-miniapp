// ============================================
// Supabase Data Layer for Mini App
// ============================================

import {
  getDevPreviewAffiliateData,
  getDevPreviewCommissions,
  getDevPreviewTransferRequests,
  getDevPreviewTutorialVideos,
  isDevPreviewEnabled,
} from "@/lib/dev-preview";
import { supabase } from "@/lib/supabase";
import { normalizeVoucherCode } from "@/lib/voucher";
import type {
  Banner,
  Category,
  Customer,
  IMEI,
  Order,
  OrderItem,
  Package,
  PackageHistoryEntry,
  Product,
  ShippingAddress,
  TutorialVideo,
  WalletVoucher,
} from "@/types";

// ── Banners ─────────────────────────────────────────────────────────────────
export async function fetchBanners(): Promise<Banner[]> {
  const { data, error } = await supabase
    .from("banners")
    .select("id, image_url, title, subtitle, link_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((b: any) => ({
    id: b.id,
    image_url: b.image_url,
    title: b.title ?? null,
    subtitle: b.subtitle ?? null,
    link_url: b.link_url ?? null,
  }));
}

// ── Categories ──────────────────────────────────────────────────────────────
export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    icon: c.icon ?? "package",
    color: c.color ?? "#666",
    image_url: c.image_url ?? undefined,
  }));
}

// ── Products ────────────────────────────────────────────────────────────────
const resolveCover = (p: { image_url?: string | null; image_urls?: string[] | null }): string => {
  if (p.image_urls && p.image_urls.length > 0) return p.image_urls[0];
  return p.image_url ?? "";
};

const resolveGallery = (p: { image_url?: string | null; image_urls?: string[] | null }): string[] | undefined => {
  if (p.image_urls && p.image_urls.length > 0) return p.image_urls;
  return p.image_url ? [p.image_url] : undefined;
};

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(slug)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    category: p.category_id ?? "",
    description: p.description ?? "",
    image_url: resolveCover(p),
    gallery: resolveGallery(p),
    price: Number(p.price),
    rating: p.rating ? Number(p.rating) : undefined,
    reviews_count: p.reviews_count ?? undefined,
    is_featured: p.is_featured ?? false,
    stock_quantity: Number(p.stock_quantity ?? 0),
    affiliate_commission: Number(p.affiliate_commission ?? 0),
  }));
}

export async function fetchProductById(id: string): Promise<Product | null> {
  const { data: p, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!p) return null;

  let gallery = resolveGallery(p as any);

  // Fallback: if no image_urls on row, try the legacy product_images table
  if (!gallery) {
    const { data: images } = await supabase
      .from("product_images")
      .select("url")
      .eq("product_id", id)
      .order("sort_order", { ascending: true });
    const fromTable = (images ?? []).map((i) => i.url);
    if (fromTable.length > 0) gallery = fromTable;
  }

  return {
    id: p.id,
    name: p.name,
    category: p.category_id ?? "",
    description: p.description ?? "",
    image_url: resolveCover(p as any),
    gallery,
    price: Number(p.price),
    rating: p.rating ? Number(p.rating) : undefined,
    reviews_count: p.reviews_count ?? undefined,
    is_featured: (p as any).is_featured ?? false,
    stock_quantity: Number((p as any).stock_quantity ?? 0),
    affiliate_commission: Number((p as any).affiliate_commission ?? 0),
  };
}

// ── Packages ────────────────────────────────────────────────────────────────
export async function fetchPackages(): Promise<Package[]> {
  const { data, error } = await supabase
    .from("packages")
    .select("*")
    .eq("is_active", true)
    .order("price", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    type: p.type as Package["type"],
    duration_days: p.duration_days,
    fixed_expiry_date: p.fixed_expiry_date ?? null,
    price: Number(p.price),
    description: p.description ?? "",
  }));
}

export async function fetchPackageById(id: string): Promise<Package | null> {
  const { data: p, error } = await supabase
    .from("packages")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    type: p.type as Package["type"],
    duration_days: p.duration_days,
    fixed_expiry_date: (p as any).fixed_expiry_date ?? null,
    price: Number(p.price),
    description: p.description ?? "",
  };
}

// ── Customer ────────────────────────────────────────────────────────────────
export async function fetchCustomerByZaloId(zaloId: string): Promise<Customer | null> {
  const { data: c, error } = await supabase
    .from("customers")
    .select("*")
    .eq("zalo_id", zaloId)
    .maybeSingle();
  if (error) throw error;
  if (!c) return null;

  // Get IMEI IDs linked to this customer
  const { data: imeis } = await supabase
    .from("imeis")
    .select("id")
    .eq("customer_id", c.id);

  return {
    id: c.id,
    phone: c.phone ?? "",
    name: c.name,
    zalo_name: c.zalo_name ?? undefined,
    avatar_url: c.avatar_url ?? undefined,
    imei_ids: (imeis ?? []).map((i) => i.id),
  };
}

// ── IMEIs (for a customer) ──────────────────────────────────────────────────
export async function fetchMyIMEIs(customerId: string): Promise<IMEI[]> {
  // 1. Fetch IMEIs with their product and current package, including retired packages.
  const { data: imeis, error } = await supabase
    .from("imeis")
    .select("*, products(id, name, image_url, image_urls), active_package:packages!imeis_active_package_id_fkey(name)")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!imeis?.length) return [];

  const imeiIds = imeis.map((i) => i.id);

  // 2. Fetch package relationships
  const { data: rels } = await supabase
    .from("imei_packages")
    .select("imei_id, package_id")
    .in("imei_id", imeiIds);

  const pkgMap = new Map<string, string[]>();
  for (const r of rels ?? []) {
    const arr = pkgMap.get(r.imei_id) ?? [];
    arr.push(r.package_id);
    pkgMap.set(r.imei_id, arr);
  }

  // 3. Fetch package activation history
  const { data: activations } = await supabase
    .from("package_activations")
    .select("*")
    .in("imei_id", imeiIds)
    .order("started_at", { ascending: true });

  const historyMap = new Map<string, PackageHistoryEntry[]>();
  for (const a of activations ?? []) {
    const arr = historyMap.get(a.imei_id) ?? [];
    arr.push({
      package_id: a.package_id,
      started_at: a.started_at,
      ended_at: a.ended_at ?? undefined,
    });
    historyMap.set(a.imei_id, arr);
  }

  // 4. Map to app IMEI type
  return imeis.map((i) => {
    const prod = (i as any).products as
      | { id: string; name: string; image_url: string | null; image_urls: string[] | null }
      | null
      | undefined;
    const productImage = prod
      ? (prod.image_urls && prod.image_urls.length > 0 ? prod.image_urls[0] : prod.image_url)
      : null;
    return {
      id: i.id,
      imei_number: i.imei_number,
      customer_id: i.customer_id ?? undefined,
      status: i.status as IMEI["status"],
      package_ids: pkgMap.get(i.id) ?? [],
      active_package_id: i.active_package_id ?? undefined,
      active_package_name: i.active_package?.name ?? undefined,
      activation_date: i.activation_date ?? undefined,
      expiry_date: i.expiry_date ?? undefined,
      linked_at: i.linked_at ?? undefined,
      created_at: i.created_at ?? new Date().toISOString(),
      package_history: historyMap.get(i.id),
      product_id: prod?.id ?? undefined,
      product_name: prod?.name ?? undefined,
      product_image: productImage ?? undefined,
      notes: i.notes ?? undefined,
      customer_note: (i as any).customer_note ?? undefined,
    };
  });
}

// ── Orders (for a customer) ─────────────────────────────────────────────────
export async function fetchMyOrders(customerId: string): Promise<Order[]> {
  // 1. Fetch orders
  const { data: orders, error } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!orders?.length) return [];

  const orderIds = orders.map((o) => o.id);

  // 2. Fetch order items
  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .in("order_id", orderIds);

  const itemsMap = new Map<number, OrderItem[]>();
  for (const it of items ?? []) {
    const arr = itemsMap.get(it.order_id) ?? [];
    arr.push({
      id: it.id,
      product_id: it.product_id ?? undefined,
      imei_id: it.imei_id ?? undefined,
      package_id: it.package_id ?? undefined,
      name: it.name,
      thumbnail: it.thumbnail ?? undefined,
      unit_price: Number(it.unit_price),
      quantity: it.quantity,
      subtotal: Number(it.subtotal),
    });
    itemsMap.set(it.order_id, arr);
  }

  // 3. Map to app Order type
  return orders.map((o) => {
    const shipping = o.shipping_address as ShippingAddress | null;
    return {
      id: o.id,
      kind: o.kind as Order["kind"],
      customer_id: o.customer_id,
      items: itemsMap.get(o.id) ?? [],
      subtotal: Number(o.subtotal),
      shipping_fee: Number(o.shipping_fee),
      discount: Number(o.discount),
      voucher_code: o.voucher_code ?? null,
      total: Number(o.total),
      payment_method: o.payment_method as Order["payment_method"],
      payment_status: o.payment_status as Order["payment_status"],
      status: o.status as Order["status"],
      shipping: shipping ?? undefined,
      created_at: o.created_at ?? new Date().toISOString(),
      paid_at: o.paid_at ?? null,
      updated_at: o.updated_at ?? null,
    };
  });
}

// ── Eligible packages for a specific IMEI ───────────────────────────────────
export async function fetchEligiblePackages(imeiId: string): Promise<Package[]> {
  const { data: rels, error } = await supabase
    .from("imei_packages")
    .select("package_id, packages(*)")
    .eq("imei_id", imeiId);
  if (error) throw error;

  return (rels ?? [])
    .map((r: any) => r.packages)
    .filter(Boolean)
    .map((p: any) => ({
      id: p.id,
      name: p.name,
      type: p.type as Package["type"],
      duration_days: p.duration_days,
      price: Number(p.price),
      description: p.description ?? "",
    }));
}

// ── Fetch single IMEI by number (for QR activation) ────────────────────────
export async function fetchIMEIByNumber(imeiNumber: string): Promise<IMEI | null> {
  const { data: i, error } = await supabase
    .from("imeis")
    .select("*")
    .eq("imei_number", imeiNumber)
    .maybeSingle();
  if (error) throw error;
  if (!i) return null;

  return {
    id: i.id,
    imei_number: i.imei_number,
    customer_id: i.customer_id ?? undefined,
    status: i.status as IMEI["status"],
    package_ids: [],
    active_package_id: i.active_package_id ?? undefined,
    activation_date: i.activation_date ?? undefined,
    expiry_date: i.expiry_date ?? undefined,
    linked_at: i.linked_at ?? undefined,
    created_at: i.created_at ?? new Date().toISOString(),
    notes: i.notes ?? undefined,
    customer_note: (i as any).customer_note ?? undefined,
  };
}

// ── Update customer note ────────────────────────────────────────────────────
export async function updateCustomerNote(imeiId: string, note: string | null) {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return;
  }
  const { error } = await supabase
    .from("imeis")
    .update({ customer_note: note ? note.trim() : null } as any)
    .eq("id", imeiId);
  if (error) throw error;
}

// ── Link IMEI (call Edge Function) ──────────────────────────────────────────
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export async function linkIMEI(
  imeiNumber: string,
  customerId: string,
  productId: string,
): Promise<{ imei: any; eligible_packages: Package[] }> {
  // Get current session for auth header
  const { data: { session } } = await supabase.auth.getSession();

  const res = await fetch(`${SUPABASE_URL}/functions/v1/link-imei`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
    },
    body: JSON.stringify({
      imei_number: imeiNumber,
      customer_id: customerId,
      product_id: productId,
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errBody.error ?? `Link failed: ${res.status}`);
  }

  return res.json();
}

// ── Lookup IMEI (call Edge Function) ────────────────────────────────────────
// Dùng EF (service-role) để xem được IMEI thuộc tài khoản khác — RLS chặn
// đọc trực tiếp khi customer_id khác caller.
export type ImeiLookupResult =
  | { exists: false }
  | {
      exists: true;
      status: string;
      ownership: "mine" | "unowned" | "other" | "legacy_unlinked" | "unavailable";
      imei_id?: string;
      can_transfer?: boolean;
      can_renew?: boolean;
      can_claim?: boolean;
      pending_transfer_request_id?: string | null;
      reason?: string;
      // Chỉ có khi ownership='other' — context để user B quyết định
      // gia hạn (giữ chủ) hay đổi chủ.
      expiry_date?: string | null;
      activation_date?: string | null;
      active_package_id?: string | null;
      active_package_name?: string | null;
      active_package_duration_days?: number | null;
      product_id?: string | null;
      product_name?: string | null;
      eligible_package_ids?: string[];
    };

export async function lookupIMEI(imeiNumber: string): Promise<ImeiLookupResult> {
  const { data: { session } } = await supabase.auth.getSession();

  const res = await fetch(`${SUPABASE_URL}/functions/v1/imei-lookup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
    },
    body: JSON.stringify({ imei_number: imeiNumber }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errBody.error ?? `Lookup failed: ${res.status}`);
  }

  return res.json();
}

export async function linkLegacyIMEI(imeiNumber: string): Promise<string> {
  const { data, error } = await supabase.rpc("request_imei_claim", {
    p_imei_number: imeiNumber,
  });
  if (error) throw new Error(error.message);
  if (typeof data?.imei_id !== "string") throw new Error("Vui lòng mở lại Mini App để nhận SIM.");
  return data.imei_id;
}

export interface MyTransferRequest {
  id: string;
  imei_id: string;
  imei_number: string;
  status: "pending" | "approved" | "rejected";
  request_note: string | null;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export async function requestIMEITransfer(
  imeiNumber: string,
  note?: string,
): Promise<{ request_id: string; imei_id: string; status: string }> {
  const { data, error } = await supabase.rpc("request_imei_transfer", {
    p_imei_number: imeiNumber,
    p_note: note?.trim() || null,
  });
  if (error) throw new Error(error.message);
  if (!data || typeof data.request_id !== "string") {
    throw new Error("Không gửi được yêu cầu đổi chủ.");
  }
  return data as { request_id: string; imei_id: string; status: string };
}

export async function fetchMyTransferRequests(): Promise<MyTransferRequest[]> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return getDevPreviewTransferRequests();
  }
  const { data, error } = await supabase.rpc("get_my_transfer_requests");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as MyTransferRequest[]) : [];
}

// ── Set renewal_intent on an order (call Edge Function) ───────────────────
// Optional khảo sát ngắn ở trang success: "Bạn có nhu cầu gia hạn không?"
// Lưu vào orders.renewal_intent. EF verify caller là chủ order.
export async function setRenewalIntent(
  orderId: number,
  intent: boolean | null,
): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();

  const res = await fetch(`${SUPABASE_URL}/functions/v1/set-renewal-intent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
    },
    body: JSON.stringify({ order_id: orderId, intent }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errBody.error ?? `Set renewal_intent failed: ${res.status}`);
  }
}

// ── Linkable products (filter by can_link_imei only) ─────────────────────────
// Độc lập với is_active: admin có thể bán sản phẩm trên shop nhưng không cho
// link IMEI, hoặc cho link IMEI nhưng KHÔNG bán trên shop. Chỉ check
// can_link_imei ở đây — is_active dành riêng cho catalog shop.
export interface LinkableProduct {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  image_urls: string[];
}

export async function fetchLinkableProducts(): Promise<LinkableProduct[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, description, image_url, image_urls")
    .eq("can_link_imei", true)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

// ── Affiliate ────────────────────────────────────────────────────────────────

import type {
  AffiliateCommission,
  AffiliateStats,
  Referral,
} from "@/types";

/**
 * Fetch all affiliate data for a customer:
 * - Stats (total approved/pending commissions, referee count)
 * - Referrer info (who referred me)
 * - List of referees I invited
 *
 * Uses get_customer_public_info RPC to bypass RLS while only exposing
 * id, name, avatar_url (no phone/zalo_id).
 */
export async function fetchAffiliateData(
  customerId: string,
): Promise<{ stats: AffiliateStats; referees: Referral[] }> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return getDevPreviewAffiliateData();
  }
  // 1. My referees (people I referred)
  const { data: referralRows } = await supabase
    .from("referrals")
    .select("id, referrer_id, referee_id, created_at")
    .eq("referrer_id", customerId)
    .order("created_at", { ascending: false });

  const referees: Referral[] = [];
  if (referralRows && referralRows.length > 0) {
    const refereeIds = referralRows.map((r) => r.referee_id);

    // Use RPC to get public info (bypasses RLS safely)
    const { data: customers } = await supabase
      .rpc("get_customer_public_info", { p_customer_ids: refereeIds });
    type PubInfo = { id: string; name: string; avatar_url: string | null };
    const custMap = new Map<string, PubInfo>(
      ((customers ?? []) as PubInfo[]).map((c) => [c.id, c]),
    );

    // Check if referees have any delivered orders (via RPC to bypass orders RLS)
    const { data: orderStatus } = await supabase
      .rpc("check_referees_ordered", { p_referee_ids: refereeIds });
    const orderedSet = new Set(
      (orderStatus ?? [])
        .filter((o: { has_ordered: boolean }) => o.has_ordered)
        .map((o: { customer_id: string }) => o.customer_id),
    );

    for (const r of referralRows) {
      const c = custMap.get(r.referee_id);
      referees.push({
        id: r.id,
        referrer_id: r.referrer_id,
        referee_id: r.referee_id,
        created_at: r.created_at,
        referee_name: c?.name,
        referee_avatar: c?.avatar_url ?? undefined,
        has_ordered: orderedSet.has(r.referee_id),
      });
    }
  }

  // 2. Who referred me? (Supports both external Dealer and CTV customer)
  let referrer: AffiliateStats["referrer"] = undefined;
  const { data: refInfo, error: refInfoError } = await supabase.rpc("get_my_referrer_info");
  if (!refInfoError && refInfo && typeof refInfo === "object" && "name" in refInfo) {
    const info = refInfo as { type?: "dealer" | "customer"; name?: string; avatar_url?: string | null };
    if (info.name) {
      referrer = {
        type: info.type,
        name: info.name,
        avatar_url: info.avatar_url ?? undefined,
      };
    }
  }

  // 3. Commission totals
  const referralIds = referees.map((r) => r.id);
  let total_approved = 0;
  let total_pending = 0;

  if (referralIds.length > 0) {
    const { data: commissions } = await supabase
      .from("affiliate_commissions")
      .select("total_commission, status")
      .in("referral_id", referralIds);

    for (const c of commissions ?? []) {
      const amount = Number(c.total_commission);
      if (c.status === "approved") total_approved += amount;
      if (c.status === "pending") total_pending += amount;
    }
  }

  // 4. Withdrawals (already withdrawn)
  const { data: withdrawals } = await supabase
    .from("affiliate_withdrawals")
    .select("amount")
    .eq("customer_id", customerId);
  const total_withdrawn = (withdrawals ?? []).reduce(
    (s, w) => s + Number(w.amount),
    0,
  );

  return {
    stats: {
      total_approved,
      total_pending,
      total_withdrawn,
      balance: total_approved - total_withdrawn,
      total_referees: referees.length,
      referrer,
    },
    referees,
  };
}

/**
 * Fetch commission history for a referrer.
 */
export async function fetchCommissions(
  customerId: string,
): Promise<AffiliateCommission[]> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return getDevPreviewCommissions();
  }
  // Get all my referral IDs first
  const { data: referralRows } = await supabase
    .from("referrals")
    .select("id, referee_id")
    .eq("referrer_id", customerId);

  if (!referralRows || referralRows.length === 0) return [];

  const referralIds = referralRows.map((r) => r.id);
  const refereeIds = referralRows.map((r) => r.referee_id);

  // Get referee names (via RPC to bypass RLS)
  const { data: customers } = await supabase
    .rpc("get_customer_public_info", { p_customer_ids: refereeIds });
  const referralToReferee = new Map<string, string>(
    referralRows.map((r) => [r.id, r.referee_id]),
  );
  type PubInfo2 = { id: string; name: string; avatar_url: string | null };
  const custNameMap = new Map<string, string>(
    ((customers ?? []) as PubInfo2[]).map((c) => [c.id, c.name]),
  );

  // Get commissions
  const { data: commissions } = await supabase
    .from("affiliate_commissions")
    .select("*")
    .in("referral_id", referralIds)
    .order("created_at", { ascending: false });

  if (!commissions || commissions.length === 0) return [];

  // Get product names
  const productIds = [...new Set(commissions.map((c) => c.product_id).filter(Boolean))];
  const { data: products } = await supabase
    .from("products")
    .select("id, name, image_url")
    .in("id", productIds);
  const prodMap = new Map(
    (products ?? []).map((p) => [p.id, p]),
  );

  return commissions.map((c) => {
    const refereeId = referralToReferee.get(c.referral_id);
    const prod = c.product_id ? prodMap.get(c.product_id) : null;
    return {
      id: c.id,
      order_id: c.order_id,
      product_name: prod?.name ?? "Sản phẩm",
      product_thumbnail: prod?.image_url ?? undefined,
      referee_name: refereeId ? (custNameMap.get(refereeId) ?? "Khách hàng") : "Khách hàng",
      commission_rate: Number(c.commission_rate),
      item_subtotal: Number(c.item_subtotal),
      total_commission: Number(c.total_commission),
      status: c.status as AffiliateCommission["status"],
      created_at: c.created_at,
      approved_at: c.approved_at ?? undefined,
    };
  });
}

// ── Tutorial Videos ─────────────────────────────────────────────────────────
export async function fetchTutorialVideos(): Promise<TutorialVideo[]> {
  const { data, error } = await (supabase as any)
    .from("tutorial_videos")
    .select("id, title, description, category, video_url, thumbnail_url, is_featured, sort_order")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    // Graceful empty list before migration 20261207204500_tutorial_videos.sql is applied
    if (error.code === "42P01" || error.code === "PGRST205") {
      return import.meta.env.DEV && isDevPreviewEnabled()
        ? getDevPreviewTutorialVideos()
        : [];
    }
    throw error;
  }

  const rows = (data ?? []).map((v: any) => ({
    id: v.id,
    title: v.title,
    description: v.description ?? null,
    category: v.category ?? "Quản lý SIM và đơn hàng",
    video_url: v.video_url,
    thumbnail_url: v.thumbnail_url ?? null,
    is_featured: Boolean(v.is_featured),
    sort_order: Number(v.sort_order ?? 0),
  }));

  if (rows.length === 0 && import.meta.env.DEV && isDevPreviewEnabled()) {
    return getDevPreviewTutorialVideos();
  }

  return rows;
}

// ── Vouchers ─────────────────────────────────────────────────────────────────

function mapWalletVoucher(raw: any): WalletVoucher {
  return {
    id: String(raw.id),
    voucher_id: String(raw.voucher_id),
    code: String(raw.code),
    name: String(raw.name ?? ""),
    description: raw.description ?? null,
    scope: raw.scope as WalletVoucher["scope"],
    product_id: raw.product_id ?? null,
    product_name: raw.product_name ?? null,
    product_image: raw.product_image ?? null,
    discount_type: raw.discount_type as WalletVoucher["discount_type"],
    discount_value: Number(raw.discount_value ?? 0),
    max_discount: raw.max_discount != null ? Number(raw.max_discount) : null,
    min_order_amount: Number(raw.min_order_amount ?? 0),
    max_uses: raw.max_uses != null ? Number(raw.max_uses) : null,
    used_count: Number(raw.used_count ?? 0),
    is_quota_exhausted: Boolean(raw.is_quota_exhausted),
    starts_at: raw.starts_at ?? null,
    expires_at: raw.expires_at ?? null,
    is_active: Boolean(raw.is_active),
    status: raw.status as WalletVoucher["status"],
    claimed_at: String(raw.claimed_at),
    reserved_order_id:
      raw.reserved_order_id != null ? Number(raw.reserved_order_id) : null,
    reserved_at: raw.reserved_at ?? null,
    used_order_id:
      raw.used_order_id != null ? Number(raw.used_order_id) : null,
    used_at: raw.used_at ?? null,
  };
}

function toVietnameseVoucherError(err: any, fallback: string): Error {
  const msg = typeof err?.message === "string" ? err.message.trim() : "";
  if (msg && /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(msg)) {
    return new Error(msg);
  }
  return new Error(fallback);
}

export async function fetchMyVouchers(): Promise<WalletVoucher[]> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return [];
  }
  const { data, error } = await supabase.rpc("get_my_vouchers");
  if (error) {
    throw toVietnameseVoucherError(error, "Không tải được ví voucher. Vui lòng thử lại.");
  }
  return Array.isArray(data) ? data.map(mapWalletVoucher) : [];
}

export async function claimVoucherByCode(
  code: string,
): Promise<{ already_claimed: boolean; voucher: WalletVoucher }> {
  const normalized = normalizeVoucherCode(code);
  if (!normalized) {
    throw new Error("Vui lòng nhập mã voucher.");
  }
  const { data, error } = await supabase.rpc("claim_voucher", {
    p_code: normalized,
  });
  if (error) {
    throw toVietnameseVoucherError(error, "Không thể lưu voucher. Vui lòng thử lại.");
  }
  if (!data || typeof data !== "object" || !(data as any).voucher) {
    throw new Error("Không thể lưu voucher. Vui lòng thử lại.");
  }
  const payload = data as { already_claimed?: boolean; voucher: any };
  return {
    already_claimed: Boolean(payload.already_claimed),
    voucher: mapWalletVoucher(payload.voucher),
  };
}

export async function releaseMyOrderVoucher(orderId: number): Promise<boolean> {
  if (import.meta.env.DEV && isDevPreviewEnabled()) {
    return true;
  }
  const { data, error } = await supabase.rpc("release_my_order_voucher", {
    p_order_id: orderId,
  });
  if (error) {
    throw toVietnameseVoucherError(error, "Không thể nhả voucher của đơn hàng.");
  }
  return Boolean(data);
}


