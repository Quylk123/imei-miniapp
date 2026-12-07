import { Box1, Category as CategoryIcon } from "iconsax-react";

import catCamera from "@/static/figma/cat-camera.png";
import catGps from "@/static/figma/cat-gps.png";
import catSim from "@/static/figma/cat-sim.png";
import catWifi from "@/static/figma/cat-wifi.png";
import type { Category } from "@/types";

interface Props {
  categories: Category[];
  activeId: string | null;
  onChange: (id: string | null) => void;
}

function resolveCategoryFallbackImage(name: string): string | null {
  const lower = name.toLowerCase();
  if (lower.includes("camera") || lower.includes("cam")) return catCamera;
  if (lower.includes("gps") || lower.includes("định vị") || lower.includes("dinh vi")) return catGps;
  if (lower.includes("wifi") || lower.includes("router") || lower.includes("mạng") || lower.includes("4g") || lower.includes("5g")) {
    return lower.includes("sim") ? catSim : catWifi;
  }
  if (lower.includes("sim")) return catSim;
  return null;
}

/**
 * Danh mục sản phẩm chuẩn Figma VT88 (6:6): ô vuông bo góc 16px, viền xanh khi active.
 */
export default function CategoryStrip({ categories, activeId, onChange }: Props) {
  const items: { id: string | null; name: string; image_url?: string }[] = [
    { id: null, name: "Tất cả" },
    ...categories.map((c) => ({ id: c.id, name: c.name, image_url: c.image_url })),
  ];
  const isCompactGrid = items.length <= 5;

  return (
    <div className={isCompactGrid ? "" : "-mx-base overflow-x-auto no-scrollbar"}>
      <div
        className={
          isCompactGrid
            ? "grid grid-cols-5 gap-1.5 py-1"
            : "flex gap-2.5 px-base py-1 min-w-max"
        }
      >
        {items.map((it) => {
          const isActive = activeId === it.id;
          const img = it.id === null ? null : it.image_url || resolveCategoryFallbackImage(it.name);

          return (
            <button
              key={it.id ?? "all"}
              type="button"
              onClick={() => onChange(it.id)}
              className={`flex flex-col items-center gap-1.5 active:scale-95 transition-transform duration-150 ${
                isCompactGrid ? "w-full min-w-0" : "w-[64px] shrink-0"
              }`}
            >
              <div
                className={`rounded-[16px] flex items-center justify-center overflow-hidden transition-colors border ${
                  isCompactGrid ? "w-full max-w-[58px] aspect-square" : "w-[58px] h-[58px]"
                } ${
                  isActive
                    ? "bg-brand-soft border-brand text-brand shadow-card"
                    : "bg-surface border-hairline-soft text-ink"
                }`}
              >
                {it.id === null ? (
                  <CategoryIcon size={24} variant={isActive ? "Bold" : "Linear"} />
                ) : img ? (
                  <span className="w-11 h-11 rounded-[11px] bg-white p-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={img}
                      alt={it.name}
                      className="w-full h-full object-contain rounded-[8px]"
                    />
                  </span>
                ) : (
                  <Box1 size={24} variant={isActive ? "Bold" : "Linear"} />
                )}
              </div>
              <span
                className={`text-[11px] leading-[1.25] text-center line-clamp-1 w-full ${
                  isActive ? "font-bold text-brand" : "font-medium text-ink"
                }`}
              >
                {it.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
