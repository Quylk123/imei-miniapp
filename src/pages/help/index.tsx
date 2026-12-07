import { ArrowDown2, ArrowRight2, Call, PlayCircle, Sms } from "iconsax-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Page from "@/components/ui/page";
import {
  HOTLINE_HOURS,
  HOTLINE_NUMBER,
  dialHotline,
  openSupportChat,
} from "@/lib/support";

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: "Làm thế nào để liên kết SIM với tài khoản?",
    a: "Mở tab \"SIM của tôi\" → bấm \"Liên kết SIM bằng mã QR\" → đặt mã QR trên SIM vào khung hình. Sau khi nhận diện thành công, chọn thiết bị bạn đang gắn SIM vào để hoàn tất.",
  },
  {
    q: "SIM 5G dùng được cho thiết bị nào?",
    a: "SIM 5G hỗ trợ camera giám sát, thiết bị định vị GPS, loa tính tiền, báo cháy và phần lớn thiết bị IoT có hỗ trợ SIM 4G/5G.",
  },
  {
    q: "Tôi có thể gia hạn SIM khi nào?",
    a: "Bạn có thể gia hạn bất kỳ lúc nào trước hoặc sau ngày hết hạn. Nếu SIM đã hết hạn quá 60 ngày mà không gia hạn, SIM sẽ tự động bị thu hồi và cần liên hệ hỗ trợ để xử lý.",
  },
  {
    q: "Gói cước có tự động gia hạn không?",
    a: "Không. Mỗi gói cước có thời hạn cố định. Khi gói hết hạn, bạn cần chủ động vào chi tiết SIM và thanh toán gia hạn để tiếp tục sử dụng.",
  },
  {
    q: "Làm sao để thanh toán?",
    a: "Ứng dụng dùng Zalo Checkout (ZaloPay / MoMo / VNPay / chuyển khoản) để xử lý thanh toán nhanh chóng ngay trên Mini App.",
  },
  {
    q: "Tôi mất SIM thì phải làm sao?",
    a: "Vui lòng liên hệ tổng đài hoặc nhắn tin Zalo OA để được hỗ trợ khoá SIM cũ và cấp lại SIM mới.",
  },
];

export default function HelpPage() {
  const navigate = useNavigate();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-6">
        {/* Card Video hướng dẫn — chuẩn Figma 29:1060 */}
        <button
          type="button"
          onClick={() => navigate("/help/videos")}
          className="w-full bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card flex items-center gap-3 text-left active:bg-surface-soft transition-colors"
        >
          <span className="w-10 h-10 rounded-[12px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <PlayCircle size={20} variant="Bold" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-bold text-ink">
              Video hướng dẫn
            </span>
            <span className="block text-[12px] text-muted mt-0.5">
              Xem từng bước sử dụng Mini App
            </span>
          </span>
          <ArrowRight2 size={16} variant="Linear" className="text-muted shrink-0" />
        </button>

        {/* Câu hỏi thường gặp */}
        <section className="space-y-3">
          <div>
            <h1 className="text-[26px] leading-[1.22] font-bold text-ink tracking-[-0.4px]">
              Câu hỏi thường gặp
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              Tìm câu trả lời nhanh cho các thắc mắc phổ biến.
            </p>
          </div>

          <ul className="bg-surface rounded-[18px] border border-hairline-soft divide-y divide-hairline-soft shadow-card overflow-hidden">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <li key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-surface-soft transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span className="flex-1 text-[14px] leading-[1.4] font-bold text-ink">
                      {item.q}
                    </span>
                    <ArrowDown2
                      size={16}
                      variant="Linear"
                      className={`text-muted shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-[13px] leading-[1.55] text-body">
                      {item.a}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Vẫn cần hỗ trợ? */}
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2.5">
          <h2 className="text-[16px] font-bold text-ink">Vẫn cần hỗ trợ?</h2>

          <button
            type="button"
            onClick={dialHotline}
            className="w-full rounded-[14px] bg-surface-soft px-3.5 py-3 flex items-center gap-3 text-left active:bg-surface-subtle transition-colors"
          >
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Call size={18} variant="Linear" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-bold text-ink">
                Hotline {HOTLINE_NUMBER}
              </span>
              <span className="block text-[11px] text-muted mt-0.5">
                {HOTLINE_HOURS}
              </span>
            </span>
            <ArrowRight2 size={15} variant="Linear" className="text-muted shrink-0" />
          </button>

          <button
            type="button"
            onClick={openSupportChat}
            className="w-full rounded-[14px] bg-surface-soft px-3.5 py-3 flex items-center gap-3 text-left active:bg-surface-subtle transition-colors"
          >
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Sms size={18} variant="Linear" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-bold text-ink">
                Nhắn tin Zalo OA
              </span>
              <span className="block text-[11px] text-muted mt-0.5">
                Phản hồi trong vòng 1 giờ
              </span>
            </span>
            <ArrowRight2 size={15} variant="Linear" className="text-muted shrink-0" />
          </button>
        </section>
      </div>
    </Page>
  );
}
