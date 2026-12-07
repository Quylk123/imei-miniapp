import { ArrowRight2, Call, Location, Sms } from "iconsax-react";

import Page from "@/components/ui/page";
import { HOTLINE_NUMBER, dialHotline, openSupportChat } from "@/lib/support";
import brandLogo from "@/static/figma/brand-logo.png";

export default function AboutPage() {
  return (
    <Page noBottomNavSpace>
      <div className="space-y-4 pb-6">
        <section className="bg-surface rounded-[18px] border border-hairline-soft p-5 shadow-card text-center space-y-3">
          <img
            src={brandLogo}
            alt="Viễn Thông 88"
            className="h-12 w-auto object-contain mx-auto"
          />
          <div>
            <h1 className="text-[20px] font-bold text-ink">Về chúng tôi</h1>
            <p className="text-[13px] text-muted mt-0.5">
              Giải pháp SIM 4G/5G chuyên dụng cho thiết bị IoT.
            </p>
          </div>
          <p className="text-[14px] leading-[1.6] text-body text-left pt-2 border-t border-hairline-soft">
            Chúng tôi cung cấp dịch vụ SIM 5G chuyên dụng cho camera giám sát, thiết bị
            định vị GPS, loa tính tiền, hệ thống báo cháy và các thiết bị IoT khác.
            Mạng lưới phủ sóng toàn quốc, hỗ trợ 24/7, kích hoạt và gia hạn linh hoạt
            ngay trên Mini App.
          </p>
        </section>

        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-3">
          <h2 className="text-[15px] font-bold text-ink">Giá trị cốt lõi</h2>
          <div className="space-y-2.5">
            <ValueCard
              title="Đơn giản"
              desc="Liên kết SIM bằng mã QR, kích hoạt một chạm, quản lý tập trung."
            />
            <ValueCard
              title="Minh bạch"
              desc="Giá gói cước niêm yết rõ ràng, không phí ẩn, không tự động trừ tiền."
            />
            <ValueCard
              title="Đồng hành"
              desc="Hỗ trợ trực tiếp qua Zalo OA và hotline phản hồi nhanh trong giờ làm việc."
            />
          </div>
        </section>

        <section className="bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-2.5">
          <h2 className="text-[15px] font-bold text-ink">Liên hệ</h2>

          <button
            type="button"
            onClick={dialHotline}
            className="w-full rounded-[14px] bg-surface-soft px-3.5 py-3 flex items-center gap-3 text-left active:bg-surface-subtle transition-colors"
          >
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Call size={18} variant="Linear" />
            </span>
            <span className="flex-1 text-[14px] font-bold text-ink">
              Hotline {HOTLINE_NUMBER}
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
            <span className="flex-1 text-[14px] font-bold text-ink">
              Zalo Official Account
            </span>
            <ArrowRight2 size={15} variant="Linear" className="text-muted shrink-0" />
          </button>

          <div className="rounded-[14px] bg-surface-soft px-3.5 py-3 flex items-start gap-3">
            <span className="w-9 h-9 rounded-[10px] bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Location size={18} variant="Linear" />
            </span>
            <span className="flex-1 text-[13px] leading-[1.45] text-body">
              Tầng 5, Toà nhà Innovation, 123 Nguyễn Huệ, Quận 1, TP. HCM
            </span>
          </div>
        </section>

        <p className="text-center text-[12px] text-muted">Phiên bản 1.0.0</p>
      </div>
    </Page>
  );
}

function ValueCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-[14px] bg-surface-soft p-3">
      <div className="text-[14px] font-bold text-ink">{title}</div>
      <div className="text-[12px] leading-[1.45] text-muted mt-0.5">{desc}</div>
    </div>
  );
}
