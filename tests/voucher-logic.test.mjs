import assert from "node:assert/strict";
import { test } from "node:test";

import {
  PENDING_VOUCHER_STORAGE_KEY,
  clearPendingVoucherCode,
  evaluateVoucherForCart,
  extractVoucherCodeFromQR,
  formatVoucherBenefit,
  formatVoucherCondition,
  getPendingVoucherCode,
  normalizeVoucherCode,
  selectBestVoucher,
  setPendingVoucherCode,
} from "../src/lib/voucher.ts";

const NOW = new Date("2026-12-09T12:00:00.000Z");

function makeVoucher(overrides = {}) {
  return {
    id: "cv-1",
    voucher_id: "v-1",
    code: "FLYER50",
    name: "Giảm giá tờ rơi",
    description: null,
    scope: "storewide",
    product_id: null,
    product_name: null,
    product_image: null,
    discount_type: "fixed",
    discount_value: 50000,
    max_discount: null,
    min_order_amount: 0,
    max_uses: null,
    used_count: 0,
    is_quota_exhausted: false,
    starts_at: "2026-12-01T00:00:00.000Z",
    expires_at: "2026-12-31T23:59:59.000Z",
    is_active: true,
    status: "available",
    claimed_at: "2026-12-08T00:00:00.000Z",
    reserved_order_id: null,
    reserved_at: null,
    used_order_id: null,
    used_at: null,
    ...overrides,
  };
}

function makeItem(overrides = {}) {
  return {
    product_id: "prod-1",
    name: "Camera EZVIZ S10",
    thumbnail: "https://example.com/cam.jpg",
    unit_price: 100000,
    quantity: 1,
    ...overrides,
  };
}

test("normalizeVoucherCode trims and uppercases", () => {
  assert.equal(normalizeVoucherCode("  flyer_50 "), "FLYER_50");
  assert.equal(normalizeVoucherCode(""), "");
});

test("extractVoucherCodeFromQR parses voucher/claim URLs and rejects plain IMEI/non-voucher QR by default", () => {
  assert.equal(
    extractVoucherCodeFromQR("https://zalo.me/s/123456/?voucher=flyer50"),
    "FLYER50",
  );
  assert.equal(
    extractVoucherCodeFromQR("/vouchers?claim=SALE_12"),
    "SALE_12",
  );
  assert.equal(
    extractVoucherCodeFromQR("https://zalo.me/s/123456/#/?voucher=tet-2027"),
    "TET-2027",
  );
  assert.equal(
    extractVoucherCodeFromQR("https://zalo.me/s/123/?imei=1234567890"),
    null,
  );
  assert.equal(extractVoucherCodeFromQR("1234567890"), null);
  assert.equal(extractVoucherCodeFromQR("ab"), null);
  assert.equal(extractVoucherCodeFromQR("https://zalo.me/s/123/?voucher=ab"), null);

  // With allowPlainCode: true (used in voucher wallet scanner)
  assert.equal(
    extractVoucherCodeFromQR("  flyer50 ", { allowPlainCode: true }),
    "FLYER50",
  );
  assert.equal(
    extractVoucherCodeFromQR("SALE_12-OK", { allowPlainCode: true }),
    "SALE_12-OK",
  );
  assert.equal(
    extractVoucherCodeFromQR("https://zalo.me/s/123/?imei=1234567890", {
      allowPlainCode: true,
    }),
    null,
  );
  assert.equal(
    extractVoucherCodeFromQR("ab", { allowPlainCode: true }),
    null,
  );
});

test("evaluateVoucherForCart checks status, active, expiry, quota, and start date in order", () => {
  const cart = [makeItem({ unit_price: 500000, quantity: 1 })];

  const used = evaluateVoucherForCart(makeVoucher({ status: "used" }), cart, NOW);
  assert.equal(used.eligible, false);
  assert.equal(used.statusTag, "used");
  assert.equal(used.discountAmount, 0);

  const reserved = evaluateVoucherForCart(makeVoucher({ status: "reserved" }), cart, NOW);
  assert.equal(reserved.eligible, false);
  assert.equal(reserved.statusTag, "reserved");

  const paused = evaluateVoucherForCart(makeVoucher({ is_active: false }), cart, NOW);
  assert.equal(paused.eligible, false);
  assert.equal(paused.statusTag, "ineligible");
  assert.equal(paused.reason, "Voucher hiện tạm dừng");

  const expired = evaluateVoucherForCart(
    makeVoucher({ expires_at: "2026-12-09T12:00:00.000Z" }),
    cart,
    NOW,
  );
  assert.equal(expired.eligible, false);
  assert.equal(expired.statusTag, "expired");
  assert.equal(expired.reason, "Voucher đã hết hạn");

  const exhausted = evaluateVoucherForCart(
    makeVoucher({ is_quota_exhausted: true, max_uses: 10, used_count: 10 }),
    cart,
    NOW,
  );
  assert.equal(exhausted.eligible, false);
  assert.equal(exhausted.statusTag, "exhausted");
  assert.equal(exhausted.reason, "Voucher đã hết lượt sử dụng");

  const upcoming = evaluateVoucherForCart(
    makeVoucher({ starts_at: "2026-12-20T00:00:00.000Z" }),
    cart,
    NOW,
  );
  assert.equal(upcoming.eligible, false);
  assert.equal(upcoming.statusTag, "upcoming");
  assert.match(upcoming.reason ?? "", /^Áp dụng từ \d{2}\/\d{2}\/\d{4}$/);
});

test("evaluateVoucherForCart enforces single-product scope, min_order_amount on eligible line only, and fixed once-per-order", () => {
  const productVoucher = makeVoucher({
    scope: "product",
    product_id: "prod-cam",
    product_name: "Camera EZVIZ S10",
    discount_type: "fixed",
    discount_value: 40000,
    min_order_amount: 150000,
  });

  // qty=2 of 100k product -> eligibleBase 200k >= 150k -> discount 40k (not 80k)
  const okEval = evaluateVoucherForCart(
    productVoucher,
    [makeItem({ product_id: "prod-cam", unit_price: 100000, quantity: 2 })],
    NOW,
  );
  assert.deepEqual(okEval, {
    eligible: true,
    discountAmount: 40000,
    statusTag: "ready",
  });

  // Missing product -> ineligible even with expensive other items
  const missingEval = evaluateVoucherForCart(
    productVoucher,
    [makeItem({ product_id: "prod-other", unit_price: 500000, quantity: 1 })],
    NOW,
  );
  assert.equal(missingEval.eligible, false);
  assert.equal(missingEval.statusTag, "ineligible");
  assert.equal(missingEval.reason, "Chỉ áp dụng cho Camera EZVIZ S10");

  // Other cart items cannot satisfy product-level min_order_amount
  const underMinEval = evaluateVoucherForCart(
    productVoucher,
    [
      makeItem({ product_id: "prod-cam", unit_price: 100000, quantity: 1 }),
      makeItem({ product_id: "prod-other", unit_price: 500000, quantity: 1 }),
    ],
    NOW,
  );
  assert.equal(underMinEval.eligible, false);
  assert.equal(underMinEval.statusTag, "ineligible");
  assert.match(underMinEval.reason ?? "", /Đơn tối thiểu/);

  // Fixed discount caps at eligibleBase
  const cappedFixed = evaluateVoucherForCart(
    makeVoucher({
      scope: "product",
      product_id: "prod-cam",
      discount_type: "fixed",
      discount_value: 120000,
    }),
    [makeItem({ product_id: "prod-cam", unit_price: 80000, quantity: 1 })],
    NOW,
  );
  assert.equal(cappedFixed.eligible, true);
  assert.equal(cappedFixed.discountAmount, 80000);
});

test("evaluateVoucherForCart computes storewide percent discount with max_discount cap", () => {
  const percentVoucher = makeVoucher({
    scope: "storewide",
    discount_type: "percent",
    discount_value: 15,
    max_discount: 50000,
  });

  const capped = evaluateVoucherForCart(
    percentVoucher,
    [makeItem({ unit_price: 200000, quantity: 2 })],
    NOW,
  );
  assert.deepEqual(capped, {
    eligible: true,
    discountAmount: 50000,
    statusTag: "ready",
  });

  const uncapped = evaluateVoucherForCart(
    percentVoucher,
    [makeItem({ unit_price: 100000, quantity: 2 })],
    NOW,
  );
  assert.deepEqual(uncapped, {
    eligible: true,
    discountAmount: 30000,
    statusTag: "ready",
  });
});

test("selectBestVoucher picks highest eligible discount and ignores ineligible ones", () => {
  const cart = [makeItem({ product_id: "prod-1", unit_price: 200000, quantity: 2 })];

  const upcomingBig = makeVoucher({
    id: "v-upcoming",
    discount_type: "fixed",
    discount_value: 200000,
    starts_at: "2026-12-20T00:00:00.000Z",
  });
  const exhaustedBig = makeVoucher({
    id: "v-exhausted",
    discount_type: "fixed",
    discount_value: 150000,
    is_quota_exhausted: true,
  });
  const wrongProduct = makeVoucher({
    id: "v-wrong",
    scope: "product",
    product_id: "prod-2",
    discount_type: "fixed",
    discount_value: 100000,
  });
  const smallReady = makeVoucher({
    id: "v-small",
    discount_type: "fixed",
    discount_value: 30000,
  });
  const bestReady = makeVoucher({
    id: "v-best",
    discount_type: "percent",
    discount_value: 15,
    max_discount: 50000,
  });

  const best = selectBestVoucher(
    [upcomingBig, exhaustedBig, wrongProduct, smallReady, bestReady],
    cart,
    NOW,
  );
  assert.ok(best);
  assert.equal(best.voucher.id, "v-best");
  assert.equal(best.discountAmount, 50000);

  assert.equal(
    selectBestVoucher([upcomingBig, exhaustedBig, wrongProduct], cart, NOW),
    null,
  );
});

test("formatVoucherBenefit and formatVoucherCondition produce readable Vietnamese text", () => {
  assert.match(
    formatVoucherBenefit({ discount_type: "fixed", discount_value: 50000, max_discount: null }),
    /Giảm 50\.000đ/,
  );
  assert.match(
    formatVoucherBenefit({ discount_type: "percent", discount_value: 15, max_discount: 50000 }),
    /Giảm 15%.*50\.000đ/,
  );
  assert.match(
    formatVoucherBenefit({ discount_type: "percent", discount_value: 12.5, max_discount: null }),
    /Giảm 12\.5%/,
  );
  assert.match(
    formatVoucherCondition(makeVoucher({ scope: "storewide", min_order_amount: 200000 })),
    /200\.000đ/,
  );
  assert.match(
    formatVoucherCondition(
      makeVoucher({
        scope: "product",
        product_id: "p1",
        product_name: "Camera EZVIZ",
        min_order_amount: 0,
      }),
    ),
    /Camera EZVIZ/,
  );
});

test("pending voucher sessionStorage helpers work safely when sessionStorage is undefined or mocked", () => {
  const previousDescriptor = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  try {
    // 1. sessionStorage undefined -> safe no-op / null
    Object.defineProperty(globalThis, "sessionStorage", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    assert.doesNotThrow(() => setPendingVoucherCode("flyer50"));
    assert.equal(getPendingVoucherCode(), null);
    assert.doesNotThrow(() => clearPendingVoucherCode());

    // 2. Mocked sessionStorage
    const store = new Map();
    Object.defineProperty(globalThis, "sessionStorage", {
      value: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
      },
      configurable: true,
      writable: true,
    });

    setPendingVoucherCode("  flyer_50 ");
    assert.equal(store.get(PENDING_VOUCHER_STORAGE_KEY), "FLYER_50");
    assert.equal(getPendingVoucherCode(), "FLYER_50");

    clearPendingVoucherCode();
    assert.equal(getPendingVoucherCode(), null);
  } finally {
    if (previousDescriptor) {
      Object.defineProperty(globalThis, "sessionStorage", previousDescriptor);
    } else {
      delete globalThis.sessionStorage;
    }
  }
});
