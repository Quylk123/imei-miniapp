import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("referral list shows who invited the member and filters people they invited", async () => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    esbuild: { jsx: "automatic" },
    resolve: { alias: { "@": new URL("../src", import.meta.url).pathname.replace(/^\/(.:)/, "$1") } },
  });
  try {
    const { ReferralList } = await server.ssrLoadModule("/src/pages/affiliate/referrals.tsx");
    const items = [
      { id: "r1", created_at: "2026-12-01T03:00:00Z", referee_name: "Kim Ngân", has_ordered: true },
      { id: "r2", created_at: "2026-12-02T03:00:00Z", referee_name: "Minh Anh", has_ordered: false },
    ];
    const render = (filter, referrer, referees = items) => renderToStaticMarkup(
      React.createElement(ReferralList, { filter, referrer, referees, onFilter: () => {} })
    );

    const all = render("all", { name: "Hoàng Nam" });
    assert.match(all, /Người giới thiệu bạn/);
    assert.match(all, /Hoàng Nam/);
    assert.match(all, /Kim Ngân/);
    assert.match(all, /Minh Anh/);

    const ordered = render("ordered", { name: "Hoàng Nam" });
    assert.match(ordered, /Kim Ngân/);
    assert.doesNotMatch(ordered, /Minh Anh/);

    const notOrdered = render("notOrdered", undefined);
    assert.match(notOrdered, /Chưa ghi nhận người giới thiệu/);
    assert.match(notOrdered, /Minh Anh/);
    assert.doesNotMatch(notOrdered, /Kim Ngân|Hoàng Nam/);

    assert.match(render("all", undefined, []), /Bạn chưa giới thiệu ai/);
  } finally {
    await server.close();
  }
});

test("deep-link ref extraction works across OpenApp path, routeParams, search, and hash", async () => {
  const { extractDeepLinkParam, normalizeReferrerPhone } = await import(
    "../src/lib/deep-link.ts"
  );

  // Normalization cases
  assert.equal(normalizeReferrerPhone("0365661559"), "0365661559");
  assert.equal(normalizeReferrerPhone(" 0365 661 559 "), "0365661559");
  assert.equal(normalizeReferrerPhone("+84365661559"), "0365661559");
  assert.equal(normalizeReferrerPhone("84365661559"), "0365661559");
  assert.equal(normalizeReferrerPhone("12345"), null);
  assert.equal(normalizeReferrerPhone(""), null);

  // Multi-source extraction priority
  assert.equal(
    extractDeepLinkParam("ref", { openAppPath: "/help/videos?ref=0365661559" }),
    "0365661559",
  );
  assert.equal(
    extractDeepLinkParam("ref", { routeParams: { ref: "0365661559" } }),
    "0365661559",
  );
  assert.equal(
    extractDeepLinkParam("ref", { search: "?ref=0365661559" }),
    "0365661559",
  );
  assert.equal(
    extractDeepLinkParam("ref", { hash: "#/help/videos?ref=0365661559" }),
    "0365661559",
  );
  assert.equal(
    extractDeepLinkParam("ref", {
      openAppPath: "/help/videos?ref=0911111111",
      routeParams: { ref: "0922222222" },
      search: "?ref=0933333333",
    }),
    "0911111111",
  );
});
