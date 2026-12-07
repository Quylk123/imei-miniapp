import { useEffect, useRef, useState } from "react";

import type { Banner } from "@/types";

interface Props {
  banners: Banner[];
}

export default function BannerCarousel({ banners }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      setActive(idx);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || banners.length <= 1) return;
    const id = setInterval(() => {
      const next = (active + 1) % banners.length;
      el.scrollTo({ left: el.clientWidth * next, behavior: "smooth" });
    }, 4000);
    return () => clearInterval(id);
  }, [active, banners.length]);

  const handleClick = (b: Banner) => {
    if (!b.link_url) return;
    if (/^https?:\/\//i.test(b.link_url)) {
      window.open(b.link_url, "_blank", "noopener,noreferrer");
    } else {
      window.location.assign(b.link_url);
    }
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-base px-base gap-md"
      >
        {banners.map((b) => (
          <div
            key={b.id}
            onClick={() => handleClick(b)}
            className={`snap-start shrink-0 w-full relative rounded-[20px] overflow-hidden aspect-[16/9] vt88-shimmer shadow-card ${
              b.link_url ? "cursor-pointer" : ""
            }`}
          >
            <img
              src={b.image_url}
              alt={b.title ?? "Banner"}
              className="absolute inset-0 w-full h-full object-cover"
            />
            {(b.title || b.subtitle) && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/20 to-transparent" />
                <div
                  className={`absolute ${
                    banners.length > 1 ? "bottom-8" : "bottom-base"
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
      {banners.length > 1 && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2 py-1 rounded-full bg-ink/30 backdrop-blur-sm">
          {banners.map((_, i) => (
            <span
              key={i}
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
