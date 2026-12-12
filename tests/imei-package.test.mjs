import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isFreePackage,
  isPackageSelectable,
  previewExpiry,
  resolveTargetPackage,
} from "../src/lib/imei-package.ts";

const NOW = new Date("2026-12-07T00:00:00.000Z").getTime();

const FREE_TRIAL = {
  id: "pkg-free",
  name: "Gói dùng thử 3 ngày",
  type: "trial",
  duration_days: 3,
  price: 0,
  description: "",
  is_active: true,
};

const FREE_FIXED_VALID = {
  id: "pkg-fixed-free",
  name: "Vina B0 HSD 30/01/2027",
  type: "fixed_expiry",
  duration_days: 0,
  fixed_expiry_date: "2027-01-31T08:45:00.000Z",
  price: 0,
  description: "",
  is_active: true,
};

const FREE_FIXED_EXPIRED = {
  id: "pkg-fixed-expired",
  name: "Đăng ký sẵn",
  type: "fixed_expiry",
  duration_days: 0,
  fixed_expiry_date: "2026-05-20T11:00:00.000Z",
  price: 0,
  description: "",
  is_active: true,
};

const PAID_12M = {
  id: "pkg-paid",
  name: "Vinaphone A60 – 12 tháng",
  type: "renewal",
  duration_days: 365,
  price: 480000,
  description: "",
  is_active: true,
};

const RETIRED_24M = {
  id: "pkg-retired",
  name: "Vina A0 24 tháng",
  type: "renewal",
  duration_days: 790,
  price: 780000,
  description: "",
  is_active: false,
};

const LIFETIME = {
  id: "pkg-lifetime",
  name: "Gói trọn đời",
  type: "lifetime",
  duration_days: 0,
  price: 990000,
  description: "",
  is_active: true,
};

const ALL = [FREE_TRIAL, FREE_FIXED_VALID, FREE_FIXED_EXPIRED, PAID_12M, RETIRED_24M, LIFETIME];

test("resolveTargetPackage picks free on pending_activation when unused, and falls back to paid after use", () => {
  const unused = resolveTargetPackage(
    { status: "pending_activation", package_ids: [PAID_12M.id, FREE_TRIAL.id], package_history: [] },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(unused?.mode, "free");
  assert.equal(unused?.pkg.id, FREE_TRIAL.id);

  const used = resolveTargetPackage(
    {
      status: "pending_activation",
      package_ids: [PAID_12M.id, FREE_TRIAL.id],
      package_history: [{ package_id: FREE_TRIAL.id, started_at: "2026-12-01T00:00:00Z" }],
    },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(used?.mode, "paid");
  assert.equal(used?.pkg.id, PAID_12M.id);
});

test("resolveTargetPackage handles paid-only, free-only, retired packages, and proxy payments", () => {
  const paidOnly = resolveTargetPackage(
    { status: "pending_activation", package_ids: [RETIRED_24M.id, PAID_12M.id] },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(paidOnly?.mode, "paid");
  assert.equal(paidOnly?.pkg.id, PAID_12M.id);

  const freeOnlyUnused = resolveTargetPackage(
    { status: "pending_activation", package_ids: [FREE_FIXED_VALID.id] },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(freeOnlyUnused?.mode, "free");

  const freeOnlyUsed = resolveTargetPackage(
    {
      status: "locked",
      package_ids: [FREE_FIXED_VALID.id],
      package_history: [{ package_id: FREE_FIXED_VALID.id, started_at: "2026-11-01T00:00:00Z" }],
    },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(freeOnlyUsed, null);

  // Proxy cannot use trial OR 0đ fixed_expiry
  const proxyFreeOnly = resolveTargetPackage(
    { status: "pending_activation", package_ids: [FREE_FIXED_VALID.id, FREE_TRIAL.id] },
    ALL,
    { isProxy: true, now: NOW },
  );
  assert.equal(proxyFreeOnly, null);

  const proxyBoth = resolveTargetPackage(
    { status: "locked", package_ids: [FREE_TRIAL.id, PAID_12M.id] },
    ALL,
    { isProxy: true, now: NOW },
  );
  assert.equal(proxyBoth?.mode, "paid");
  assert.equal(proxyBoth?.pkg.id, PAID_12M.id);
});

test("isPackageSelectable filters out retired and expired fixed_expiry packages", () => {
  assert.equal(isFreePackage(FREE_FIXED_VALID), true);
  assert.equal(isPackageSelectable(FREE_FIXED_VALID, NOW), true);
  assert.equal(isPackageSelectable(FREE_FIXED_EXPIRED, NOW), false);
  assert.equal(isPackageSelectable(RETIRED_24M, NOW), false);
});

test("previewExpiry calculates activated stack, locked reset, fixed_expiry, and lifetime", () => {
  const locked = previewExpiry("locked", "2026-10-01T00:00:00Z", PAID_12M, NOW);
  assert.equal(locked.inlineText, "07/12/2027 (+365 ngày)");

  const activated = previewExpiry("activated", "2027-01-07T00:00:00Z", PAID_12M, NOW);
  assert.equal(activated.inlineText, "07/01/2028 (+365 ngày)");

  const fixed = previewExpiry("pending_activation", null, FREE_FIXED_VALID, NOW);
  assert.equal(fixed.label, "31/01/2027");

  const life = previewExpiry("pending_activation", null, LIFETIME, NOW);
  assert.equal(life.inlineText, "Vĩnh viễn");
});

test("resolveTargetPackage & previewExpiry handle pre-started pending_activation deduction and stacking", () => {
  // Expired pending_activation falls back to paid package instead of free
  const expiredPending = resolveTargetPackage(
    {
      status: "pending_activation",
      expiry_date: "2026-12-01T00:00:00.000Z",
      package_ids: [FREE_TRIAL.id, PAID_12M.id],
      package_history: [],
    },
    ALL,
    { isProxy: false, now: NOW },
  );
  assert.equal(expiredPending?.mode, "paid");
  assert.equal(expiredPending?.pkg.id, PAID_12M.id);

  // Free activation on pre-dated pending_activation deducts elapsed days from activationDate
  const free12m = { ...PAID_12M, id: "free-12m", type: "trial", price: 0 };
  const deducted = previewExpiry(
    "pending_activation",
    "2027-11-19T00:00:00.000Z",
    free12m,
    NOW,
    { activationDate: "2026-11-19T00:00:00.000Z", isFree: true },
  );
  assert.equal(deducted.label, "19/11/2027");
  assert.equal(deducted.inlineText, "19/11/2027 (còn 347 ngày)");

  // Paid package on non-expired pending_activation stacks onto currentExpiry
  const stackedPending = previewExpiry(
    "pending_activation",
    "2027-01-07T00:00:00.000Z",
    PAID_12M,
    NOW,
    { isFree: false },
  );
  assert.equal(stackedPending.inlineText, "07/01/2028 (+365 ngày)");
});
