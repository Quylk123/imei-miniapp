export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full bg-surface rounded-[16px] border border-hairline-soft p-3 shadow-card flex items-stretch gap-3"
    >
      <div className="w-24 h-24 rounded-[12px] vt88-shimmer shrink-0" />
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        <div className="space-y-2">
          <div className="h-4 w-4/5 rounded-[8px] vt88-shimmer" />
          <div className="h-3 w-full rounded-[6px] vt88-shimmer" />
          <div className="h-3 w-2/3 rounded-[6px] vt88-shimmer" />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="h-5 w-24 rounded-[8px] vt88-shimmer" />
          <div className="h-8 w-20 rounded-[10px] vt88-shimmer shrink-0" />
        </div>
      </div>
    </div>
  );
}

export function ImeiCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full bg-surface rounded-[18px] border border-hairline-soft p-4 shadow-card space-y-3"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-[12px] vt88-shimmer shrink-0" />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="h-4 w-3/4 rounded-[8px] vt88-shimmer" />
          <div className="h-3 w-1/2 rounded-[6px] vt88-shimmer" />
        </div>
        <div className="h-6 w-20 rounded-full vt88-shimmer shrink-0" />
      </div>
      <div className="pt-3 border-t border-hairline-soft flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-3 w-16 rounded-[6px] vt88-shimmer" />
          <div className="h-4 w-24 rounded-[8px] vt88-shimmer" />
        </div>
        <div className="h-9 w-24 rounded-[12px] vt88-shimmer shrink-0" />
      </div>
      <div className="pt-2.5 border-t border-hairline-soft flex items-center justify-between gap-2">
        <div className="h-3 w-36 rounded-[6px] vt88-shimmer" />
        <div className="h-7 w-14 rounded-[10px] vt88-shimmer shrink-0" />
      </div>
    </div>
  );
}

export function OrderRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full bg-surface rounded-[18px] border border-hairline p-4 shadow-card space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-24 rounded-[8px] vt88-shimmer" />
        <div className="h-6 w-20 rounded-full vt88-shimmer" />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-[12px] vt88-shimmer shrink-0" />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="h-4 w-5/6 rounded-[8px] vt88-shimmer" />
          <div className="h-3 w-1/3 rounded-[6px] vt88-shimmer" />
        </div>
      </div>
      <div className="pt-3 border-t border-hairline-soft flex items-center justify-between gap-2">
        <div className="h-3.5 w-20 rounded-[6px] vt88-shimmer" />
        <div className="h-5 w-24 rounded-[8px] vt88-shimmer" />
      </div>
    </div>
  );
}

export function VideoListSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Đang tải video hướng dẫn...</span>
      <div
        aria-hidden="true"
        className="w-full bg-surface rounded-[20px] border border-hairline-soft overflow-hidden shadow-card"
      >
        <div className="h-44 w-full vt88-shimmer" />
        <div className="p-4 space-y-2">
          <div className="h-4 w-4/5 rounded-[8px] vt88-shimmer" />
          <div className="h-3 w-full rounded-[6px] vt88-shimmer" />
        </div>
      </div>
      {[0, 1].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="w-full bg-surface rounded-[16px] border border-hairline-soft p-3.5 shadow-card flex items-center gap-3"
        >
          <div className="w-20 h-14 rounded-[10px] vt88-shimmer shrink-0" />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="h-4 w-4/5 rounded-[8px] vt88-shimmer" />
            <div className="h-3 w-2/3 rounded-[6px] vt88-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BannerSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-[20px] aspect-[16/9] vt88-shimmer shadow-card"
    />
  );
}

export function CategoryStripSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-5 gap-1.5 py-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="w-full min-w-0 flex flex-col items-center gap-1.5">
          <div className="w-full max-w-[58px] aspect-square rounded-[16px] border border-hairline-soft vt88-shimmer" />
          <div className="h-[14px] w-11 rounded-[4px] vt88-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function HomeUtilitiesSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3">
      <div className="rounded-[20px] p-4 min-h-[144px] bg-surface border border-hairline-soft shadow-card flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="w-10 h-10 rounded-[12px] vt88-shimmer shrink-0" />
          <div className="h-6 w-14 rounded-full vt88-shimmer shrink-0" />
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-5 w-24 rounded-[8px] vt88-shimmer" />
          <div className="h-3.5 w-32 rounded-[6px] vt88-shimmer" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-surface rounded-[16px] border border-hairline-soft p-2.5 flex flex-col items-center justify-center gap-1.5 shadow-card"
          >
            <div className="w-9 h-9 rounded-[12px] vt88-shimmer" />
            <div className="h-[13px] w-12 rounded-[4px] vt88-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}
