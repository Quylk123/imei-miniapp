import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TouchEvent } from "react";

import type { Banner } from "@/types";

interface Props {
  banners: Banner[];
}

const AUTOPLAY_MS = 4000;
const TRANSITION_MS = 380;

/**
 * Carousel banner căn giữa toàn khung (aspect-[16/9]) và xoay vòng tròn vô hạn
 * (clone đầu/cuối để vuốt tay hoặc auto-play đều nối tiếp mượt, không giật lùi).
 */
export default function BannerCarousel({ banners }: Props) {
  const count = banners.length;
  const isLoopable = count > 1;

  // [lastClone, ...banners, firstClone] khi có >= 2 banner
  const slides = useMemo(
    () => (isLoopable ? [banners[count - 1], ...banners, banners[0]] : banners),
    [banners, count, isLoopable],
  );

  // trackIndex = 1 tương ứng banners[0] khi isLoopable
  const [trackIndex, setTrackIndex] = useState(isLoopable ? 1 : 0);
  const [animated, setAnimated] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchRef = useRef<{
    startX: number;
    startY: number;
    axis: "x" | "y" | null;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Reset khi danh sách banner thay đổi
  useEffect(() => {
    setAnimated(false);
    setTrackIndex(count > 1 ? 1 : 0);
    setDragOffset(0);
    setIsDragging(false);
  }, [count]);

  // Bật lại transition ở frame kế tiếp sau bước nhảy ngầm từ clone -> thật
  useEffect(() => {
    if (animated) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setAnimated(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [animated]);

  // Bước nhảy ngầm khi dừng ở slide clone đầu (0) hoặc cuối (count + 1)
  const snapFromClone = useCallback(() => {
    if (!isLoopable) return;
    setTrackIndex((curr) => {
      if (curr === 0) {
        setAnimated(false);
        return count;
      }
      if (curr === count + 1) {
        setAnimated(false);
        return 1;
      }
      return curr;
    });
  }, [count, isLoopable]);

  // Fallback nếu onTransitionEnd bị bỏ qua (tab nền / prefers-reduced-motion)
  useEffect(() => {
    if (!isLoopable) return;
    if (trackIndex !== 0 && trackIndex !== count + 1) return;
    const t = setTimeout(snapFromClone, TRANSITION_MS + 60);
    return () => clearTimeout(t);
  }, [trackIndex, count, isLoopable, snapFromClone]);

  // Auto-play xoay vòng tròn theo chiều tiến
  useEffect(() => {
    if (!isLoopable || isDragging) return;
    const id = setInterval(() => {
      setAnimated(true);
      setTrackIndex((curr) => (curr >= count + 1 ? 2 : curr + 1));
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [count, isLoopable, isDragging]);

  const active = isLoopable ? (((trackIndex - 1) % count) + count) % count : 0;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!isLoopable || e.touches.length !== 1) return;
    // Nếu đang nằm trên clone thì đưa về slide thật trước khi kéo
    if (trackIndex === 0) {
      setAnimated(false);
      setTrackIndex(count);
    } else if (trackIndex === count + 1) {
      setAnimated(false);
      setTrackIndex(1);
    }
    const t = e.touches[0];
    touchRef.current = { startX: t.clientX, startY: t.clientY, axis: null, moved: false };
    suppressClickRef.current = false;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const st = touchRef.current;
    if (!st || !isLoopable || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;

    if (!st.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      st.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }
    if (st.axis !== "x") return;

    st.moved = true;
    setIsDragging(true);
    setDragOffset(dx);
  };

  const handleTouchEnd = () => {
    const st = touchRef.current;
    touchRef.current = null;
    if (!st || !isLoopable) return;

    const width = containerRef.current?.clientWidth || 320;
    const threshold = Math.min(56, width * 0.18);

    if (st.axis === "x" && st.moved) {
      suppressClickRef.current = true;
      setAnimated(true);
      if (dragOffset <= -threshold) {
        setTrackIndex((curr) => Math.min(count + 1, curr + 1));
      } else if (dragOffset >= threshold) {
        setTrackIndex((curr) => Math.max(0, curr - 1));
      }
    }

    setIsDragging(false);
    setDragOffset(0);
  };

  const handleClick = (b: Banner) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (!b.link_url) return;
    if (/^https?:\/\//i.test(b.link_url)) {
      window.open(b.link_url, "_blank", "noopener,noreferrer");
    } else {
      window.location.assign(b.link_url);
    }
  };

  const goTo = (index: number) => {
    if (!isLoopable) return;
    setAnimated(true);
    setTrackIndex(index + 1);
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative w-full rounded-[20px] overflow-hidden aspect-[16/9] shadow-card select-none touch-pan-y"
    >
      <div
        onTransitionEnd={snapFromClone}
        className="flex h-full will-change-transform"
        style={{
          transform: `translate3d(calc(${-trackIndex * 100}% + ${dragOffset}px), 0, 0)`,
          transition:
            animated && !isDragging
              ? `transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
              : "none",
        }}
      >
        {slides.map((b, idx) => (
          <div
            key={`${b.id}-${idx}`}
            onClick={() => handleClick(b)}
            className={`w-full h-full shrink-0 relative vt88-shimmer ${
              b.link_url ? "cursor-pointer" : ""
            }`}
          >
            <img
              src={b.image_url}
              alt={b.title ?? "Banner"}
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
            />
            {(b.title || b.subtitle) && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/20 to-transparent" />
                <div
                  className={`absolute ${
                    isLoopable ? "bottom-8" : "bottom-base"
                  } left-base right-base text-white`}
                >
                  {b.title && (
                    <div className="text-[20px] leading-[1.3] font-bold tracking-[-0.2px]">
                      {b.title}
                    </div>
                  )}
                  {b.subtitle && (
                    <div className="text-[13px] leading-[1.4] mt-0.5 text-white/90">
                      {b.subtitle}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {isLoopable && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2 py-1 rounded-full bg-ink/30 backdrop-blur-sm">
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Xem banner ${i + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                goTo(i);
              }}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? "w-4 bg-white" : "w-1.5 bg-white/55"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
