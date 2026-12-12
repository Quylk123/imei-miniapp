import type { Package, PackageHistoryEntry } from "@/types";

export interface PackageCandidate extends Package {
  is_active?: boolean | null;
}

export interface TargetPackageResolution {
  pkg: PackageCandidate;
  mode: "free" | "paid";
}

export interface ExpiryPreview {
  label: string;
  sub: string;
  inlineText: string;
}

export function isFreePackage(pkg: Pick<Package, "type" | "price">): boolean {
  return pkg.type === "trial" || Number(pkg.price) === 0;
}

export function isPackageSelectable(pkg: PackageCandidate, now = Date.now()): boolean {
  if (pkg.is_active === false) return false;
  if (pkg.type === "fixed_expiry") {
    if (!pkg.fixed_expiry_date) return false;
    const ts = new Date(pkg.fixed_expiry_date).getTime();
    return Number.isFinite(ts) && ts > now;
  }
  return true;
}

export function hasUsedFreePackage(
  packageHistory: PackageHistoryEntry[] | undefined,
  allPackages: PackageCandidate[],
): boolean {
  if (!packageHistory?.length) return false;
  const freePkgIds = new Set(
    allPackages.filter((p) => isFreePackage(p)).map((p) => p.id),
  );
  return packageHistory.some((h) => freePkgIds.has(h.package_id));
}

export function resolveTargetPackage(
  imeiLike: {
    status: string;
    expiry_date?: string | null;
    package_ids: string[];
    package_history?: PackageHistoryEntry[];
  },
  allPackages: PackageCandidate[],
  opts: { isProxy: boolean; now?: number },
): TargetPackageResolution | null {
  const now = opts.now ?? Date.now();
  const idSet = new Set(imeiLike.package_ids);
  const eligible = allPackages.filter(
    (p) => idSet.has(p.id) && isPackageSelectable(p, now),
  );

  if (opts.isProxy) {
    const paidPkg = eligible.find((p) => !isFreePackage(p));
    return paidPkg ? { pkg: paidPkg, mode: "paid" } : null;
  }

  const freePkg = eligible.find((p) => isFreePackage(p));
  const paidPkg = eligible.find((p) => !isFreePackage(p));
  const usedFree = hasUsedFreePackage(imeiLike.package_history, allPackages);

  const pendingExpired = Boolean(
    imeiLike.expiry_date && new Date(imeiLike.expiry_date).getTime() <= now,
  );
  if (imeiLike.status === "pending_activation" && !usedFree && !pendingExpired && freePkg) {
    return { pkg: freePkg, mode: "free" };
  }

  return paidPkg ? { pkg: paidPkg, mode: "paid" } : null;
}

export function previewExpiry(
  imeiStatus: string,
  currentExpiry: string | null | undefined,
  pkg: Pick<Package, "type" | "duration_days" | "fixed_expiry_date">,
  now = Date.now(),
  opts?: { activationDate?: string | null; isFree?: boolean },
): ExpiryPreview {
  const formatDate = (d: Date) =>
    d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  if (pkg.type === "fixed_expiry" && pkg.fixed_expiry_date) {
    const fixedTs = new Date(pkg.fixed_expiry_date).getTime();
    const currentTs =
      (imeiStatus === "activated" || (imeiStatus === "pending_activation" && !opts?.isFree)) && currentExpiry
        ? new Date(currentExpiry).getTime()
        : 0;
    const finalTs = Math.max(fixedTs, Number.isFinite(currentTs) ? currentTs : 0);
    const days = Math.max(0, Math.ceil((finalTs - now) / 86400000));
    const label = formatDate(new Date(finalTs));
    const usedFixed = finalTs === fixedTs;
    return {
      label,
      sub: usedFixed
        ? `Còn ${days} ngày`
        : `Giữ hạn cũ · còn ${days} ngày`,
      inlineText: `${label} (còn ${days} ngày)`,
    };
  }

  if (pkg.duration_days === 0) {
    return {
      label: "Vĩnh viễn",
      sub: "Không giới hạn",
      inlineText: "Vĩnh viễn",
    };
  }

  if (imeiStatus === "pending_activation" && opts?.isFree && opts?.activationDate) {
    const actTs = new Date(opts.activationDate).getTime();
    const startTs = Number.isFinite(actTs) ? actTs : now;
    const newExpiry = new Date(startTs + pkg.duration_days * 86400000);
    const days = Math.max(0, Math.ceil((newExpiry.getTime() - now) / 86400000));
    const label = formatDate(newExpiry);
    return {
      label,
      sub: `Còn ${days} ngày`,
      inlineText: `${label} (còn ${days} ngày)`,
    };
  }

  const curTs = currentExpiry ? new Date(currentExpiry).getTime() : Number.NaN;
  const baseTs =
    (imeiStatus === "activated" || imeiStatus === "pending_activation") &&
    Number.isFinite(curTs) &&
    curTs > now
      ? curTs
      : now;
  const newExpiry = new Date(baseTs + pkg.duration_days * 86400000);
  const days = Math.max(0, Math.ceil((newExpiry.getTime() - now) / 86400000));
  const label = formatDate(newExpiry);
  return {
    label,
    sub: `Còn ${days} ngày`,
    inlineText: `${label} (+${pkg.duration_days} ngày)`,
  };
}
