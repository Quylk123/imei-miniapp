import { Play, PlayCircle, Video as VideoIcon } from "iconsax-react";
import { useEffect, useMemo, useState } from "react";

import EmptyState from "@/components/common/empty-state";
import { VideoListSkeleton } from "@/components/common/skeleton";
import Page from "@/components/ui/page";
import Sheet from "@/components/ui/sheet";
import { fetchTutorialVideos } from "@/data/supabase";
import type { TutorialVideo } from "@/types";

export default function HelpVideosPage() {
  const [videos, setVideos] = useState<TutorialVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<TutorialVideo | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTutorialVideos()
      .then((rows) => {
        if (!cancelled) {
          setVideos(rows);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Chưa tải được danh sách video.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = useMemo(() => {
    if (videos.length === 0) return null;
    return videos.find((v) => v.is_featured) ?? videos[0];
  }, [videos]);

  const grouped = useMemo(() => {
    const rest = featured ? videos.filter((v) => v.id !== featured.id) : videos;
    const map = new Map<string, TutorialVideo[]>();
    for (const v of rest) {
      const cat = v.category || "Hướng dẫn sử dụng";
      const list = map.get(cat) ?? [];
      list.push(v);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [videos, featured]);

  return (
    <Page noBottomNavSpace>
      <div className="space-y-5 pb-6">
        {loading ? (
          <VideoListSkeleton />
        ) : error ? (
          <div className="bg-surface rounded-[18px] border border-hairline-soft p-5 text-center space-y-2 shadow-card">
            <div className="text-[15px] font-bold text-ink">
              Không tải được video hướng dẫn
            </div>
            <p className="text-[13px] text-muted">{error}</p>
          </div>
        ) : videos.length === 0 ? (
          <EmptyState
            icon={<VideoIcon size={30} variant="Linear" />}
            title="Chưa có video hướng dẫn"
            description="Admin chưa đăng tải video hướng dẫn nào. Vui lòng quay lại sau hoặc xem mục Câu hỏi thường gặp."
          />
        ) : (
          <>
            {/* Featured video card chuẩn Figma 74:1856 */}
            {featured && (
              <button
                type="button"
                onClick={() => setActiveVideo(featured)}
                className="w-full text-left bg-surface rounded-[20px] border border-hairline-soft overflow-hidden shadow-card active:opacity-95 transition-opacity"
              >
                <div className="relative h-44 vt88-hero-gradient flex items-center justify-center overflow-hidden">
                  {featured.thumbnail_url ? (
                    <>
                      <img
                        src={featured.thumbnail_url}
                        alt={featured.title}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-ink/35" />
                    </>
                  ) : (
                    <>
                      <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full border border-white/10" />
                      <div className="pointer-events-none absolute -right-4 -top-4 w-32 h-32 rounded-full border border-white/15" />
                      <div className="absolute top-4 left-4 w-8 h-1 rounded-full bg-accent" />
                    </>
                  )}

                  <span className="relative z-10 w-12 h-12 rounded-full bg-surface text-brand flex items-center justify-center shadow-float">
                    <Play size={22} variant="Bold" />
                  </span>
                </div>

                <div className="p-4">
                  <div className="text-[11px] font-bold uppercase tracking-[0.4px] text-brand">
                    {featured.category}
                  </div>
                  <h2 className="text-[17px] leading-[1.3] font-bold text-ink mt-1">
                    {featured.title}
                  </h2>
                  {featured.description && (
                    <p className="text-[13px] leading-[1.45] text-muted mt-1 line-clamp-2">
                      {featured.description}
                    </p>
                  )}
                </div>
              </button>
            )}

            {/* Các nhóm video khác */}
            {grouped.map(([category, list]) => (
              <section key={category} className="space-y-3">
                <h2 className="text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px]">
                  {category}
                </h2>
                <div className="space-y-2.5">
                  {list.map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => setActiveVideo(video)}
                      className="w-full text-left bg-surface rounded-[16px] border border-hairline-soft p-3 shadow-card flex items-center gap-3 active:bg-surface-soft transition-colors"
                    >
                      <div className="relative w-24 h-16 rounded-[12px] bg-brand-soft overflow-hidden flex items-center justify-center shrink-0">
                        {video.thumbnail_url ? (
                          <img
                            src={video.thumbnail_url}
                            alt={video.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <VideoIcon size={22} variant="Linear" className="text-brand" />
                        )}
                        <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-surface text-brand flex items-center justify-center shadow-card">
                          <PlayCircle size={15} variant="Bold" />
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] leading-[1.35] font-bold text-ink line-clamp-1">
                          {video.title}
                        </div>
                        {video.description && (
                          <div className="text-[12px] leading-[1.4] text-muted line-clamp-2 mt-0.5">
                            {video.description}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>

      {/* Sheet phát video trực tiếp */}
      <Sheet
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title={activeVideo?.title}
      >
        {activeVideo && (
          <div className="px-base pb-base space-y-3">
            <div className="rounded-[16px] overflow-hidden bg-black">
              <video
                key={activeVideo.id}
                src={activeVideo.video_url}
                poster={activeVideo.thumbnail_url ?? undefined}
                controls
                playsInline
                autoPlay
                className="w-full max-h-[60vh] object-contain"
              />
            </div>
            {activeVideo.description && (
              <p className="text-[13px] leading-[1.5] text-body">
                {activeVideo.description}
              </p>
            )}
          </div>
        )}
      </Sheet>
    </Page>
  );
}
