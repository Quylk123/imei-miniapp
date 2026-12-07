import QRCode from "qrcode";

const FALLBACK_APP_ID = "3621082239322355630";

export function getMiniAppId(): string {
  const w = window as Window & { APP_ID?: string; ZALO_APP_ID?: string };
  if (w.APP_ID && w.APP_ID !== "undefined") return w.APP_ID;
  if (w.ZALO_APP_ID && w.ZALO_APP_ID !== "undefined") return w.ZALO_APP_ID;
  return FALLBACK_APP_ID;
}

export function buildImeiQrUrl(imeiNumber: string): string {
  return `https://zalo.me/s/${getMiniAppId()}/?imei=${encodeURIComponent(imeiNumber)}`;
}

export function buildProductShareUrl(productId: string, refPhone?: string): string {
  const base = `https://zalo.me/s/${getMiniAppId()}/products/${encodeURIComponent(productId)}`;
  return refPhone ? `${base}?ref=${encodeURIComponent(refPhone)}` : base;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 480,
    margin: 2,
    color: {
      dark: "#102747",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });
}

export async function generateSimQrDataUrl(imeiNumber: string): Promise<string> {
  return generateQrDataUrl(buildImeiQrUrl(imeiNumber));
}
