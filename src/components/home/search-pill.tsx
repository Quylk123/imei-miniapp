import { ArrowLeft2, CloseCircle, CloseSquare, SearchNormal1 } from "iconsax-react";
import { useEffect, useRef, type ReactNode } from "react";

const ZALO_ACTION_RESERVED = 96;
const SAFE_TOP = "max(env(safe-area-inset-top), 32px)";

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export default function SearchPill({
  value,
  onChange,
  placeholder = "Tìm thiết bị, gói cước...",
  autoFocus,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoFocus]);

  return (
    <div className="flex items-center h-11 px-4 rounded-full bg-surface border border-brand shadow-card">
      <SearchNormal1 size={18} variant="Linear" className="text-brand shrink-0" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 ml-sm bg-transparent outline-none text-[14px] leading-[1.4] text-ink placeholder:text-muted-soft"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Xóa từ khóa"
          className="ml-sm text-muted-soft active:text-ink shrink-0"
        >
          <CloseSquare size={18} variant="Linear" />
        </button>
      )}
    </div>
  );
}

interface OverlayProps {
  open: boolean;
  value: string;
  onChange: (v: string) => void;
  onClose: () => void;
  placeholder?: string;
  /** Nội dung kết quả hiển thị ngay trong màn tìm kiếm (nền sáng, cuộn được). */
  children?: ReactNode;
}

/**
 * Màn tìm kiếm toàn trang: nút quay lại bên trái (tránh capsule Zalo bên phải),
 * ô nhập viền brand, kết quả hiển thị trực tiếp trên nền sáng — không scrim mờ.
 */
export function SearchOverlay({
  open,
  value,
  onChange,
  onClose,
  placeholder = "Tìm thiết bị, gói cước...",
  children,
}: OverlayProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-canvas">
      <div
        className="bg-surface border-b border-hairline-soft pb-3 pl-2 shrink-0"
        style={{
          paddingTop: SAFE_TOP,
          paddingRight: `${ZALO_ACTION_RESERVED}px`,
        }}
      >
        <div className="flex items-center gap-1 pt-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="w-10 h-10 rounded-full text-ink flex items-center justify-center shrink-0 active:bg-surface-subtle transition-colors"
          >
            <ArrowLeft2 size={22} variant="Linear" />
          </button>
          <div className="flex-1 min-w-0 flex items-center h-11 px-3.5 rounded-full bg-surface border-[1.5px] border-brand">
            <SearchNormal1 size={18} variant="Linear" className="text-brand shrink-0" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                // Enter: ẩn bàn phím để xem trọn kết quả, giữ nguyên màn tìm kiếm.
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              placeholder={placeholder}
              className="flex-1 min-w-0 ml-sm bg-transparent outline-none text-[14px] text-ink placeholder:text-muted-soft [&::-webkit-search-cancel-button]:hidden"
            />
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  inputRef.current?.focus();
                }}
                aria-label="Xóa từ khóa"
                className="ml-xs text-muted-soft active:text-ink shrink-0"
              >
                <CloseCircle size={18} variant="Linear" />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-base pt-base pb-8">
        {children}
      </div>
    </div>
  );
}
