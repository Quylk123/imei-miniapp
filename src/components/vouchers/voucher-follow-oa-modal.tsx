import { Refresh2, TickCircle, TicketDiscount } from "iconsax-react";
import { useEffect, useRef, useState } from "react";

import Button from "@/components/ui/button";
import { isDevPreviewEnabled } from "@/lib/dev-preview";
import { checkFollowedOA, requestFollowOA } from "@/lib/support";

const VOUCHER_FOLLOW_OA_DECLINED_MESSAGE =
  "Bạn cần quan tâm Zalo OA Viễn Thông 88 để nhận voucher này.";

const FOLLOW_VOUCHER_BENEFITS = [
  "Lưu ngay voucher ưu đãi vào ví để tự động giảm giá khi mua hàng",
  "Nhận thông báo ưu đãi mới và nhắc gia hạn SIM trước khi hết hạn",
  "Hỗ trợ kỹ thuật trực tiếp qua Zalo OA Viễn Thông 88",
];

interface Props {
  open: boolean;
  code: string | null;
  onFollowed: (code: string) => void;
  onDismiss: () => void;
}

export default function VoucherFollowOAModal({
  open,
  code,
  onFollowed,
  onDismiss,
}: Props) {
  const [following, setFollowing] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const autoPromptedRef = useRef<string | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!open || !code) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, code]);

  useEffect(() => {
    if (!open || !code) {
      autoPromptedRef.current = null;
      setNotice(null);
      setFollowing(false);
      setRechecking(false);
      return;
    }
    if (autoPromptedRef.current === code) return;
    if (import.meta.env.DEV && isDevPreviewEnabled()) return;

    autoPromptedRef.current = code;
    let cancelled = false;
    setNotice(null);
    setFollowing(true);

    requestFollowOA({
      declinedMessage: VOUCHER_FOLLOW_OA_DECLINED_MESSAGE,
    })
      .then((result) => {
        if (cancelled || unmountedRef.current) return;
        setFollowing(false);
        if (result.followed) {
          onFollowed(code);
        } else if (result.message) {
          setNotice(result.message);
        }
      })
      .catch(() => {
        if (!cancelled && !unmountedRef.current) {
          setFollowing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, onFollowed, open]);

  if (!open || !code) return null;

  const busy = following || rechecking;

  const handleFollowOA = async () => {
    if (busy) return;
    setFollowing(true);
    setNotice(null);
    const result = await requestFollowOA({
      declinedMessage: VOUCHER_FOLLOW_OA_DECLINED_MESSAGE,
    });
    if (unmountedRef.current) return;
    setFollowing(false);
    if (result.followed) {
      onFollowed(code);
    } else if (result.message) {
      setNotice(result.message);
    }
  };

  const handleRecheck = async () => {
    if (busy) return;
    setRechecking(true);
    setNotice(null);
    const followed = await checkFollowedOA();
    if (unmountedRef.current) return;
    setRechecking(false);
    if (followed) {
      onFollowed(code);
    } else {
      setNotice(
        "Hệ thống chưa ghi nhận bạn đã quan tâm OA Viễn Thông 88. Vui lòng bấm Quan tâm OA phía trên.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-base">
      <div
        aria-hidden="true"
        onClick={() => {
          if (!busy) onDismiss();
        }}
        className="absolute inset-0 bg-ink/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-follow-oa-title"
        className="relative w-full max-w-[364px] rounded-[24px] bg-surface border border-hairline-soft overflow-hidden shadow-float"
      >
        <div className="vt88-hero-gradient px-5 py-6 text-center text-white relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-8 -bottom-10 w-28 h-28 rounded-full border border-white/10" />
          <span className="relative z-10 w-14 h-14 mx-auto rounded-[18px] bg-white/15 border border-white/20 backdrop-blur-sm flex items-center justify-center">
            <TicketDiscount size={26} variant="Bold" className="text-white" />
          </span>
          <h2
            id="voucher-follow-oa-title"
            className="relative z-10 text-[18px] leading-[1.35] font-bold mt-3.5"
          >
            Quan tâm Zalo OA để nhận voucher
          </h2>
          <p className="relative z-10 text-[13px] leading-[1.45] text-white/85 mt-1.5">
            Quan tâm OA chính thức của Viễn Thông 88 để lưu mã ưu đãi vào ví của bạn.
          </p>
          <div className="relative z-10 mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[12px] font-medium">
            <span>Mã ưu đãi:</span>
            <span className="font-mono font-bold tracking-wide">{code}</span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <ul className="space-y-2.5">
            {FOLLOW_VOUCHER_BENEFITS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13px] leading-[1.45] text-body"
              >
                <TickCircle
                  size={18}
                  variant="Bold"
                  className="text-brand shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {notice && (
            <div
              role="alert"
              className="rounded-[12px] bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-[1.45] text-warning-text font-medium"
            >
              {notice}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <Button
              fullWidth
              onClick={() => void handleFollowOA()}
              disabled={busy}
            >
              {following ? "Đang mở xác nhận..." : "Quan tâm OA & Nhận voucher"}
            </Button>
            <button
              type="button"
              onClick={() => void handleRecheck()}
              disabled={busy}
              className="w-full h-10 rounded-[12px] text-[13px] font-semibold text-muted flex items-center justify-center gap-1.5 active:bg-surface-soft transition-colors disabled:opacity-50"
            >
              <Refresh2 size={15} variant="Linear" />
              <span>
                {rechecking ? "Đang kiểm tra..." : "Tôi đã quan tâm, kiểm tra lại"}
              </span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              disabled={busy}
              className="w-full h-9 rounded-[12px] text-[13px] font-medium text-muted-soft active:bg-surface-soft transition-colors disabled:opacity-50"
            >
              Để sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
