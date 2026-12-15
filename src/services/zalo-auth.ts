// ============================================
// Zalo Mini App Authentication Service — v2
// ============================================
// Flow:
// 1. Request Zalo permissions (userInfo + phoneNumber)
// 2. Gather user profile + phone token + access token
// 3. Decode phone ON CLIENT (VN IP) via Zalo Graph API
// 4. Send decoded identity fields to the Edge Function
// 5. Edge Function creates the Supabase Auth user/session

import {
  authorize,
  getAccessToken,
  getPhoneNumber,
  getSetting,
  getUserInfo,
  nativeStorage,
  removeStorage,
} from "zmp-sdk";

import { withTimeout } from "@/lib/async";
import { supabase } from "@/lib/supabase";
import {
  authStorage,
  authStorageKey,
  bindZaloSessionIdentity,
  isZaloMiniApp,
} from "@/lib/auth-storage";
import type { AuthResponse, Customer } from "@/types";

const EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/zalo-auth`;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const ZALO_APP_SECRET = import.meta.env.VITE_ZALO_APP_SECRET as string;

const ZALO_SILENT_TIMEOUT_MS = 6000;
const AUTH_ENDPOINT_TIMEOUT_MS = 15000;

// ── Storage keys ────────────────────────────────────────────────────────────
const CUSTOMER_STORAGE_KEY = "imei_customer";
const MEMBER_STORAGE_KEY = `${authStorageKey}:member`;
const LOGGED_OUT_STORAGE_KEY = `${authStorageKey}:logged-out`;

export async function hasSignedInBefore(): Promise<boolean> {
  return (await authStorage.getItem(MEMBER_STORAGE_KEY)) === "1" || Boolean(getCachedCustomer());
}

export function rememberMember() {
  return authStorage.setItem(MEMBER_STORAGE_KEY, "1");
}

export async function hasExplicitlyLoggedOut(): Promise<boolean> {
  return (await authStorage.getItem(LOGGED_OUT_STORAGE_KEY)) === "1";
}

export function markLoggedOut() {
  return authStorage.setItem(LOGGED_OUT_STORAGE_KEY, "1");
}

export function clearLoggedOut() {
  return authStorage.removeItem(LOGGED_OUT_STORAGE_KEY);
}

export function clearStoredSession() {
  return authStorage.removeItem(authStorageKey);
}

export function getCachedCustomer(): Customer | null {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedCustomer(customer: Customer): void {
  try {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
  } catch {
    // Ignore
  }
}

export function clearAuthCache(): void {
  try {
    localStorage.removeItem(CUSTOMER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// ── Referrer storage (affiliate deep link) ──────────────────────────────────
// The ref captured from `?ref=` deep links is the referrer's phone number.
// Backend resolves phone → customer_id via `resolve_referral_phone` RPC.
const REFERRER_STORAGE_KEY = "imei_referrer_phone";

export function getStoredReferrerPhone(): string | null {
  try {
    const stored = nativeStorage.getItem(REFERRER_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // Ignore when nativeStorage is unavailable.
  }
  try {
    return localStorage.getItem(REFERRER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredReferrerPhone(phone: string): void {
  try {
    nativeStorage.setItem(REFERRER_STORAGE_KEY, phone);
  } catch {
    // Ignore when nativeStorage is unavailable.
  }
  try {
    localStorage.setItem(REFERRER_STORAGE_KEY, phone);
  } catch {
    // Ignore
  }
}

export function clearStoredReferrerPhone(): void {
  try {
    nativeStorage.removeItem(REFERRER_STORAGE_KEY);
    if (nativeStorage.getItem(REFERRER_STORAGE_KEY)) {
      void Promise.resolve(removeStorage({ keys: [REFERRER_STORAGE_KEY] })).catch(() => {});
    }
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(REFERRER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// ── Step 1: Request Zalo Permissions ────────────────────────────────────────
export async function requestZaloPermissions(): Promise<void> {
  await authorize({
    scopes: ["scope.userInfo", "scope.userPhonenumber"],
  });
}

// ── Step 2: Get Zalo User Profile ───────────────────────────────────────────
export async function getZaloUserProfile(): Promise<{
  id: string;
  name: string;
  avatar: string;
}> {
  const { userInfo } = await getUserInfo({ autoRequestPermission: false });
  return {
    id: userInfo.id,
    name: userInfo.name ?? "Zalo User",
    avatar: userInfo.avatar ?? "",
  };
}

// ── Step 3: Get Phone Token ─────────────────────────────────────────────────
export async function getZaloPhoneToken(): Promise<string | null> {
  try {
    const result = await getPhoneNumber();
    return result?.token ?? null;
  } catch (err) {
    console.warn("[zalo-auth] getPhoneNumber failed:", err);
    return null;
  }
}

// ── Step 4: Get Access Token ────────────────────────────────────────────────
export async function getZaloAccessToken(): Promise<string | null> {
  try {
    const result = await getAccessToken();
    return result ?? null;
  } catch (err) {
    console.warn("[zalo-auth] getAccessToken failed:", err);
    return null;
  }
}

// ── Step 5: Decode phone ON CLIENT (VN IP) ──────────────────────────────────
// Zalo Graph API rejects the foreign IP used by the Supabase Edge Function.
export async function decodePhoneOnClient(
  accessToken: string,
  phoneToken: string,
): Promise<string | null> {
  try {
    if (!ZALO_APP_SECRET) {
      console.error("[zalo-auth] VITE_ZALO_APP_SECRET is missing");
      return null;
    }

    const res = await fetch("https://graph.zalo.me/v2.0/me/info", {
      method: "GET",
      headers: {
        access_token: accessToken,
        code: phoneToken,
        secret_key: ZALO_APP_SECRET,
      },
    });
    const json = await res.json();

    if (!res.ok || json.error !== 0) {
      console.warn("[zalo-auth] Client phone decode failed", {
        status: res.status,
        error: json.error,
        message: json.message,
      });
      return null;
    }

    const rawPhone = json?.data?.number;
    if (!rawPhone) return null;

    return rawPhone.startsWith("84") ? `0${rawPhone.slice(2)}` : rawPhone;
  } catch (err) {
    console.error("[zalo-auth] Client phone decode error:", err);
    return null;
  }
}

// ── Step 6: Call Edge Function ──────────────────────────────────────────────
export async function callZaloAuthEndpoint(payload: {
  zalo_id: string;
  name: string;
  avatar_url: string;
  phone: string | null;
  access_token: string | null;
  /** Referrer's phone number captured from `?ref=` deep link.
   *  Wire field name kept as `referrer_id` for edge-function compatibility. */
  referrer_id?: string | null;
  note?: string | null;
}): Promise<AuthResponse> {
  const res = await fetch(EDGE_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Auth endpoint error ${res.status}: ${errBody}`);
  }

  const data = await res.json();

  // Map response
  const customer: Customer = {
    id: data.customer.id,
    phone: data.customer.phone ?? "",
    name: data.customer.name,
    zalo_name: data.customer.zalo_name,
    avatar_url: data.customer.avatar_url,
    imei_ids: [], // Will be loaded separately
  };

  return {
    customer,
    session: data.session,
    is_new_customer: data.is_new_customer,
  };
}

async function installCustomerSession(
  profileId: string,
  result: AuthResponse,
  referrerPhone: string | null,
  isCurrent?: () => boolean,
): Promise<AuthResponse | null> {
  // Do not report success or cache a customer without an RLS-ready session.
  if (!result.session?.access_token || !result.session?.refresh_token) {
    throw new Error("Authentication response has no session");
  }
  if (isCurrent && !isCurrent()) return null;

  bindZaloSessionIdentity(profileId);
  const { data, error } = await supabase.auth.setSession({
    access_token: result.session.access_token,
    refresh_token: result.session.refresh_token,
  });
  if (isCurrent && !isCurrent()) return null;
  if (error || !data.session || data.session.user.user_metadata?.customer_id !== result.customer.id) {
    throw error ?? new Error("Session does not match customer");
  }
  if (referrerPhone) clearStoredReferrerPhone();

  // Cache customer data
  setCachedCustomer(result.customer);

  return result;
}

// ── Full Registration Flow ──────────────────────────────────────────────────
export async function fullRegistrationFlow(options?: {
  note?: string | null;
}): Promise<AuthResponse> {
  // 1. Request permissions
  await requestZaloPermissions();

  // 2. Gather data in parallel
  const [profile, phoneToken, accessToken] = await Promise.all([
    getZaloUserProfile(),
    getZaloPhoneToken(),
    getZaloAccessToken(),
  ]);

  // 3. Decode phone on the client so the request originates from the user's IP.
  const phone =
    phoneToken && accessToken
      ? await decodePhoneOnClient(accessToken, phoneToken)
      : null;

  // 4. Get referrer phone from storage (set by deep link ?ref= param)
  const referrerPhone = getStoredReferrerPhone();

  // 5. Preserve the deployed v13+ Edge Function contract.
  const result = await callZaloAuthEndpoint({
    zalo_id: profile.id,
    name: profile.name,
    avatar_url: profile.avatar,
    phone,
    access_token: accessToken,
    referrer_id: referrerPhone,
    ...(options?.note ? { note: options.note } : {}),
  });

  const installed = await installCustomerSession(profile.id, result, referrerPhone);
  if (!installed) throw new Error("Session installation cancelled");
  return installed;
}

// ── Silent Re-Authentication Flow ───────────────────────────────────────────
// When local session storage was evicted/expired after exiting Zalo, restore the
// Supabase session silently using Zalo's persisted permissions (zero popup).
export async function silentReauthFlow(options?: {
  isCurrent?: () => boolean;
}): Promise<AuthResponse | null> {
  const isCurrent = options?.isCurrent;
  if (!isZaloMiniApp()) return null;

  let authSetting: Record<string, boolean> | undefined;
  try {
    const res = await withTimeout(getSetting({}), ZALO_SILENT_TIMEOUT_MS);
    authSetting = res?.authSetting;
  } catch {
    return null;
  }
  if (!authSetting?.["scope.userInfo"]) return null;
  if (isCurrent && !isCurrent()) return null;

  const [profile, phoneToken, accessToken] = await Promise.all([
    withTimeout(getZaloUserProfile(), ZALO_SILENT_TIMEOUT_MS).catch((err: any) => {
      if (err?.code === -1401 || err?.code === -2002) return null;
      throw err;
    }),
    authSetting["scope.userPhonenumber"]
      ? withTimeout(getZaloPhoneToken(), ZALO_SILENT_TIMEOUT_MS).catch(() => null)
      : Promise.resolve(null),
    withTimeout(getZaloAccessToken(), ZALO_SILENT_TIMEOUT_MS).catch(() => null),
  ]);
  if (!profile?.id) return null;

  bindZaloSessionIdentity(profile.id);
  if (isCurrent && !isCurrent()) return null;
  if (await hasExplicitlyLoggedOut()) return null;
  if (isCurrent && !isCurrent()) return null;

  const phone =
    phoneToken && accessToken
      ? await withTimeout(decodePhoneOnClient(accessToken, phoneToken), ZALO_SILENT_TIMEOUT_MS).catch(() => null)
      : null;

  const referrerPhone = getStoredReferrerPhone();
  const result = await withTimeout(
    callZaloAuthEndpoint({
      zalo_id: profile.id,
      name: profile.name,
      avatar_url: profile.avatar,
      phone,
      access_token: accessToken,
      referrer_id: referrerPhone,
    }),
    AUTH_ENDPOINT_TIMEOUT_MS,
  );

  return installCustomerSession(profile.id, result, referrerPhone, isCurrent);
}
