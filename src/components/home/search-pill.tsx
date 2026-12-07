import { CloseCircle, CloseSquare, SearchNormal1 } from "iconsax-react";
import { useEffect, useRef } from "react";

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
}

/**
 * Search overlay chuẩn Figma VT88 (177:2396): thanh tìm kiếm trắng phía trên
 * với viền brand, nút đóng tròn xanh nhạt, nền mờ scrim bên dưới.
 */
export function SearchOverlay({
  open,
  value,
  onChange,
  onClose,
  placeholder = "Tìm thiết bị, gói cước...",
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
    <div className="fixed inset-0 z-50 flex flex-col">
      <div
        className="bg-surface border-b border-hairline-soft pb-3 px-base shadow-float"
        style={{
          paddingTop: SAFE_TOP,
          paddingRight: `${ZALO_ACTION_RESERVED}px`,
        }}
      >
        <div className="flex items-center gap-2.5 pt-2">
          <div className="flex-1 flex items-center h-11 px-4 rounded-full bg-surface border-[1.5px] border-brand">
            <SearchNormal1 size={18} variant="Linear" className="text-ink shrink-0" />
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onClose();
              }}
              placeholder={placeholder}
              className="flex-1 ml-sm bg-transparent outline-none text-[14px] text-ink placeholder:text-muted-soft"
            />
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                aria-label="Xóa"
                className="ml-xs text-muted-soft active:text-ink shrink-0"
              >
                <CloseCircle size={18} variant="Linear" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="w-10 h-10 rounded-full bg-brand-soft text-brand flex items-center justify-center shrink-0 active:opacity-80"
          >
            <CloseCircle size={20} variant="Linear" />
          </button>
        </div>
      </div>
      <div
        aria-hidden
        onClick={onClose}
        className="flex-1 bg-ink/45 backdrop-blur-[1px]"
      />
    </div>
  );
}
