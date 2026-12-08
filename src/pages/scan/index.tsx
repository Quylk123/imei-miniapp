import { ArrowLeft2, CloseSquare, ScanBarcode } from "iconsax-react";
import { useCallback, useState } from "react";
import { scanQRCode } from "zmp-sdk/apis";
import { useNavigate } from "zmp-ui";

import Button from "@/components/ui/button";
import { extractVoucherCodeFromQR, setPendingVoucherCode } from "@/lib/voucher";

const ZALO_ACTION_RESERVED = 96;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

function extractIMEI(qrContent: string): string | null {
  try {
    const url = new URL(qrContent);
    const imeiParam = url.searchParams.get("imei");
    if (imeiParam) return imeiParam;
  } catch {
    // Not a URL — treat as plain IMEI
  }

  const trimmed = qrContent.trim();
  if (/^[a-zA-Z0-9]{5,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export default function ScanPage() {
  const navigate = useNavigate();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startScan = useCallback(async () => {
    setScanning(true);
    setError(null);
    try {
      const { content } = await scanQRCode({});

      if (!content) {
        setError("Không đọc được nội dung QR. Vui lòng thử lại.");
        setScanning(false);
        return;
      }

      const voucherCode = extractVoucherCodeFromQR(content);
      if (voucherCode) {
        setPendingVoucherCode(voucherCode);
        navigate(`/vouchers?claim=${encodeURIComponent(voucherCode)}`, {
          replace: true,
        });
        return;
      }

      const imeiNumber = extractIMEI(content);
      if (!imeiNumber) {
        setError("Mã QR không phải mã thiết bị hoặc voucher hợp lệ.");
        setScanning(false);
        return;
      }

      navigate(`/activate?imei=${encodeURIComponent(imeiNumber)}`, {
        replace: true,
      });
    } catch (err: any) {
      console.error("[scan] QR scan failed:", err);
      if (err?.code === -201 || err?.message?.includes("user cancel")) {
        navigate(-1);
      } else {
        setError("Không thể mở camera. Vui lòng kiểm tra quyền truy cập.");
        setScanning(false);
      }
    }
  }, [navigate]);

  useState(() => {
    startScan();
  });

  if (error) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col">
        <header
          className="sticky top-0 z-30 bg-surface text-ink border-b border-hairline-soft"
          style={{ paddingTop: SAFE_TOP }}
        >
          <div
            className="flex items-center gap-xs"
            style={{
              minHeight: "64px",
              paddingLeft: "4px",
              paddingRight: `${ZALO_ACTION_RESERVED}px`,
            }}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Quay lại"
              className="w-11 h-11 flex items-center justify-center rounded-full text-ink active:bg-surface-subtle shrink-0"
            >
              <ArrowLeft2 size={22} variant="Linear" />
            </button>
            <div className="flex-1 text-[17px] leading-[1.3] font-bold text-ink truncate">
              Quét QR thiết bị
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center px-base text-center">
          <div className="w-16 h-16 rounded-full bg-danger-bg text-danger-text flex items-center justify-center mx-auto">
            <ScanBarcode size={30} variant="Linear" />
          </div>
          <h1 className="mt-4 text-[22px] font-bold text-ink">Lỗi quét QR</h1>
          <p className="mt-2 text-[14px] leading-[1.5] text-muted max-w-[280px]">
            {error}
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-4 text-[14px] font-semibold text-brand active:opacity-75"
          >
            Hủy
          </button>
        </div>

        <div className="bg-surface border-t border-hairline-soft px-base pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <Button fullWidth onClick={startScan}>
            Quét lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-brand-strong text-white z-50 flex flex-col">
      <header
        className="flex items-center justify-between px-base pb-md"
        style={{ paddingTop: SAFE_TOP, paddingRight: `${ZALO_ACTION_RESERVED}px` }}
      >
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Đóng"
          className="h-9 px-3 rounded-full bg-white/10 text-white text-[13px] font-semibold flex items-center gap-1.5 active:bg-white/20"
        >
          <CloseSquare size={16} variant="Linear" />
          Đóng
        </button>
        <div className="text-[16px] leading-[1.25] font-bold truncate">
          Quét QR thiết bị
        </div>
        <div className="w-9 h-9" />
      </header>

      <div className="flex-1 flex items-center justify-center px-lg">
        <div className="relative w-full max-w-[300px] aspect-square">
          <Corner pos="tl" />
          <Corner pos="tr" />
          <Corner pos="bl" />
          <Corner pos="br" />
          {scanning && (
            <div className="absolute left-0 right-0 h-[2px] bg-brand-sky shadow-[0_0_12px_#08A9ED] animate-scan" />
          )}
          <div className="absolute inset-0 flex items-center justify-center text-white/30">
            <ScanBarcode size={56} variant="Linear" />
          </div>
        </div>
      </div>

      <div className="px-base pb-[calc(24px+env(safe-area-inset-bottom))] text-center">
        <div className="text-[18px] leading-[1.3] font-bold">
          {scanning ? "Đang quét..." : "Sẵn sàng quét"}
        </div>
        <p className="text-[14px] leading-[1.45] text-white/80 mt-1.5 max-w-[280px] mx-auto">
          Đưa mã QR vào khung hình để liên kết với tài khoản của bạn.
        </p>
        <Button
          variant="soft"
          fullWidth
          className="!mt-6"
          onClick={() => navigate(-1)}
        >
          Hủy
        </Button>
      </div>

      <style>{`
        @keyframes scanline { 0% { top: 4%; } 50% { top: 92%; } 100% { top: 4%; } }
        .animate-scan { animation: scanline 2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}

function Corner({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  const map: Record<typeof pos, string> = {
    tl: "top-0 left-0 border-l-[3px] border-t-[3px] rounded-tl-xl",
    tr: "top-0 right-0 border-r-[3px] border-t-[3px] rounded-tr-xl",
    bl: "bottom-0 left-0 border-l-[3px] border-b-[3px] rounded-bl-xl",
    br: "bottom-0 right-0 border-r-[3px] border-b-[3px] rounded-br-xl",
  };
  return <span className={`absolute w-9 h-9 border-brand-sky ${map[pos]}`} />;
}
