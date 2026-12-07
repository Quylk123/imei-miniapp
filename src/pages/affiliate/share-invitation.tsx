import { DocumentDownload, ExportSquare } from "iconsax-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import ReferralSteps from "@/components/affiliate/referral-steps";
import Button from "@/components/ui/button";
import Sheet from "@/components/ui/sheet";
import { isZaloMiniApp } from "@/lib/auth-storage";
import { copyText } from "@/lib/clipboard";
import { getMiniAppId } from "@/lib/qr";

export default function ShareInvitation({
  phone,
  buttonLabel = "Chia sẻ để kiếm tiền",
}: {
  phone?: string;
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showManualLink, setShowManualLink] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [qr, setQr] = useState<{ link: string; image: string | null } | null>(null);

  const appId = open ? getMiniAppId() : "";
  const link = phone && /^\d+$/.test(appId)
    ? `https://zalo.me/s/${appId}/?${new URLSearchParams({ ref: phone })}`
    : "";
  const currentQr = qr?.link === link ? qr : null;
  const qrImage = currentQr?.image;

  useEffect(() => {
    if (!link) return;
    let active = true;
    void QRCode.toDataURL(link, { width: 480, margin: 2 }).then(
      (image) => { if (active) setQr({ link, image }); },
      () => { if (active) setQr({ link, image: null }); },
    );
    return () => { active = false; };
  }, [link]);

  function openSheet() {
    setCopied(false);
    setShowManualLink(false);
    setFeedback("");
    setOpen(true);
  }

  async function share() {
    setFeedback("");
    try {
      const { openShareSheet } = await import("zmp-sdk/apis");
      await openShareSheet({ type: "link", data: { link, chatOnly: true } });
    } catch {
      setFeedback("Chưa chia sẻ được qua Zalo. Bạn có thể thử sao chép link.");
    }
  }

  async function copy() {
    const didCopy = await copyText(link).catch(() => false);
    setCopied(didCopy);
    setShowManualLink(!didCopy);
    setFeedback(didCopy ? "Đã sao chép link giới thiệu." : "Nhấn giữ link rồi chọn Sao chép.");
  }

  async function saveQr() {
    if (!qrImage) return;
    setFeedback("");
    if (isZaloMiniApp()) {
      try {
        const { saveImageToGallery } = await import("zmp-sdk/apis");
        await saveImageToGallery({ imageBase64Data: qrImage });
        setFeedback("Đã lưu mã QR.");
      } catch {
        setFeedback("Chưa lưu được mã QR. Bạn vẫn có thể chia sẻ hoặc sao chép link.");
      }
    } else {
      const download = document.createElement("a");
      download.href = qrImage;
      download.download = "ma-qr-gioi-thieu-vien-thong-88.png";
      download.click();
    }
  }

  return (
    <>
      <Button
        type="button"
        fullWidth
        aria-haspopup="dialog"
        aria-expanded={open}
        leftIcon={<ExportSquare size={18} variant="Linear" aria-hidden="true" />}
        onClick={openSheet}
        className="!rounded-2xl !bg-[#0754bf] !font-semibold"
      >
        {buttonLabel}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <div className="mx-auto max-w-md space-y-3 px-4 pb-[env(safe-area-inset-bottom)] text-center">
          <h2 className="vt88-sheet-fade-up text-base font-semibold text-[#102747]">Cách tham gia</h2>
          <ReferralSteps animated />
          {link ? (
            <>
              <div className="vt88-qr-pop mx-auto inline-flex p-[3px] rounded-[20px] bg-gradient-to-br from-brand to-brand-sky shadow-card">
                <div className="flex h-48 w-48 items-center justify-center rounded-[17px] bg-surface p-2">
                  {qrImage ? (
                    <img src={qrImage} alt="Mã QR giới thiệu Viễn Thông 88" width={176} height={176} className="vt88-qr-img-in rounded-xl" />
                  ) : (
                    <p className="text-sm text-[#53647c]" role="status">
                      {currentQr ? "Chưa tạo được mã QR." : "Đang tạo mã QR…"}
                    </p>
                  )}
                </div>
              </div>
              {qrImage && (
                <div style={{ animationDelay: "180ms" }} className="vt88-sheet-fade-up">
                  <button
                    type="button" onClick={() => void saveQr()} aria-label="Lưu mã QR"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7f2ff] text-[#0754bf]"
                  >
                    <DocumentDownload size={20} variant="Linear" aria-hidden="true" />
                  </button>
                </div>
              )}
              <div style={{ animationDelay: "180ms" }} className="vt88-sheet-fade-up grid grid-cols-2 gap-2">
                <Button type="button" onClick={() => void share()} className="!rounded-xl !bg-[#0754bf] !px-2 !text-sm">
                  Chia sẻ qua Zalo
                </Button>
                <Button
                  type="button" variant="secondary" onClick={() => void copy()}
                  className="!rounded-xl !border-[#d5e5f8] !bg-[#e7f2ff] !px-2 !text-sm !text-[#0754bf]"
                >
                  {copied ? "Đã sao chép" : "Sao chép link"}
                </Button>
              </div>
              {feedback && <p className="text-sm text-[#53647c]" role="status">{feedback}</p>}
              {showManualLink && (
                <input
                  aria-label="Link giới thiệu" readOnly value={link} onFocus={(event) => event.currentTarget.select()}
                  className="w-full rounded-xl border border-[#cbd8e7] bg-[#f4f7fb] p-2"
                />
              )}
            </>
          ) : (
            <p className="vt88-sheet-fade-up text-sm text-[#53647c]" role="status">
              {phone ? "Chưa tạo được link giới thiệu. Vui lòng thử lại." : "Cần liên kết số điện thoại Zalo để chia sẻ link."}
            </p>
          )}
        </div>
      </Sheet>
    </>
  );
}
