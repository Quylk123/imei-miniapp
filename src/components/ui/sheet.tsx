import { ReactNode, useEffect, useRef, useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  /** Hiển thị handle bar trên cùng */
  handle?: boolean;
  /** Cho phép đóng khi tap backdrop */
  maskClosable?: boolean;
}

/**
 * Bottom sheet — slide-up từ đáy, backdrop scrim rgba(16, 39, 71, 0.5),
 * panel nền trắng (`bg-surface`), bo tròn 24px ở 2 góc trên.
 */
export default function Sheet({
  open,
  onClose,
  children,
  title,
  handle = true,
  maskClosable = true,
}: Props) {
  const [mounted, setMounted] = useState(open);
  const [show, setShow] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    setShow(false);
    const t = setTimeout(() => setMounted(false), 300);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!mounted || !open) return undefined;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      // Force initial off-screen transform paint before transitioning in
      panelRef.current?.getBoundingClientRect();
      raf2 = requestAnimationFrame(() => setShow(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [mounted, open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden
        onClick={() => maskClosable && onClose()}
        className={`absolute inset-0 bg-ink/50 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${show ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        className={`absolute left-0 right-0 bottom-0 bg-surface rounded-t-[24px] shadow-float will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${show ? "translate-y-0" : "translate-y-full"}`}
      >
        {handle && (
          <div className="flex justify-center pt-md pb-xs">
            <div className="w-10 h-1 rounded-full bg-hairline" />
          </div>
        )}
        {title && (
          <div className="px-base pb-md text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px]">
            {title}
          </div>
        )}
        <div className="max-h-[85vh] overflow-y-auto pb-base">{children}</div>
      </div>
    </div>
  );
}
