import { ExportSquare, Lock1, Play, PlayCircle, Refresh2, TickCircle, Video as VideoIcon } from "iconsax-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { openWebview } from "zmp-sdk/apis";

import EmptyState from "@/components/common/empty-state";
import { VideoListSkeleton } from "@/components/common/skeleton";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import Sheet from "@/components/ui/sheet";
import { fetchTutorialVideos } from "@/data/supabase";
import { isDevPreviewEnabled } from "@/lib/dev-preview";
import { checkFollowedOA, requestFollowOA } from "@/lib/support";
import {
  extractYouTubeId,
  getYouTubeEmbedUrl,
  resolveVideoThumbnail,
} from "@/lib/youtube";
import type { TutorialVideo } from "@/types";

const FOLLOW_BENEFITS = [
  "Xem toàn bộ video hướng dẫn cài đặt & kích hoạt SIM",
  "Nhận thông báo nhắc gia hạn trước khi SIM hết hạn",
  "Hỗ trợ kỹ thuật trực tiếp qua Zalo OA Viễn Thông 88",
];

export default function HelpVideosPage() {
  const [checkingFollow, setCheckingFollow] = useState(true);
  const [isFollowed, setIsFollowed] = useState(false);
  const [following, setFollowing] = useState(false);
  const [followNotice, setFollowNotice] = useState<string | null>(null);
  const autoPromptedRef = useRef(false);

  const [videos, setVideos] = useState<TutorialVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<TutorialVideo | null>(null);

  const verifyFollowStatus = useCallback(async () => {
    setCheckingFollow(true);
    setFollowNotice(null);
    const followed = await checkFollowedOA();
    setIsFollowed(followed);
    setCheckingFollow(false);
  }, []);

  useEffect(() => {
    void verifyFollowStatus();
  }, [verifyFollowStatus]);

  // Tự động bật sheet Quan tâm OA của Zalo ngay khi vào trang nếu chưa follow (chỉ bật 1 lần)
  useEffect(() => {
    if (checkingFollow || isFollowed || autoPromptedRef.current) return;
    if (import.meta.env.DEV && isDevPreviewEnabled()) return;
    autoPromptedRef.current = true;
    let cancelled = false;
    setFollowing(true);
    requestFollowOA()
      .then((result) => {
        if (cancelled) return;
        if (result.followed) {
          setIsFollowed(true);
        } else if (!result.declined && result.message) {
          setFollowNotice(result.message);
        }
      })
      .finally(() => {
        if (!cancelled) setFollowing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [checkingFollow, isFollowed]);

  useEffect(() => {
    if (!isFollowed) return;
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
  }, [isFollowed]);

  const handleFollowOA = async () => {
    if (following) return;
    setFollowing(true);
    setFollowNotice(null);
    const result = await requestFollowOA();
    setFollowing(false);
    if (result.followed) {
      setIsFollowed(true);
    } else if (result.message) {
      setFollowNotice(result.message);
    }
  };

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
        {checkingFollow ? (
          <VideoListSkeleton />
        ) : !isFollowed ? (
          <section className="bg-surface rounded-[22px] border border-hairline-soft overflow-hidden shadow-card">
            <div className="vt88-hero-gradient px-5 py-7 text-center text-white relative overflow-hidden">
              <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -left-8 -bottom-10 w-32 h-32 rounded-full border border-white/10" />
              <span className="relative z-10 w-14 h-14 mx-auto rounded-[18px] bg-white/15 border border-white/20 backdrop-blur-sm flex items-center justify-center">
                <Lock1 size={26} variant="Bold" className="text-white" />
              </span>
              <h2 className="relative z-10 text-[18px] leading-[1.35] font-bold mt-4">
                Quan tâm Zalo OA để xem video hướng dẫn
              </h2>
              <p className="relative z-10 text-[13px] leading-[1.45] text-white/85 mt-1.5">
                Bấm quan tâm OA chính thức của Viễn Thông 88 để mở khóa toàn bộ thư viện video hướng dẫn chi tiết.
              </p>
            </div>

            <div className="p-5 space-y-4">
              <ul className="space-y-2.5">
                {FOLLOW_BENEFITS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13px] leading-[1.45] text-body">
                    <TickCircle size={18} variant="Bold" className="text-brand shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {followNotice && (
                <div
                  role="alert"
                  className="rounded-[12px] bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-[1.45] text-warning-text font-medium"
                >
                  {followNotice}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <Button
                  fullWidth
                  onClick={() => void handleFollowOA()}
                  disabled={following}
                >
                  {following ? "Đang mở xác nhận..." : "Quan tâm OA & Mở khóa ngay"}
                </Button>
                <button
                  type="button"
                  onClick={() => void verifyFollowStatus()}
                  disabled={following}
                  className="w-full h-10 rounded-[12px] text-[13px] font-semibold text-muted flex items-center justify-center gap-1.5 active:bg-surface-soft transition-colors disabled:opacity-50"
                >
                  <Refresh2 size={15} variant="Linear" />
                  <span>Tôi đã quan tâm, kiểm tra lại</span>
                </button>
              </div>
            </div>
          </section>
        ) : loading ? (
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
            {featured && (() => {
              const featuredThumb = resolveVideoThumbnail(
                featured.video_url,
                featured.thumbnail_url,
              );
              return (
                <button
                  type="button"
                  onClick={() => setActiveVideo(featured)}
                  className="w-full text-left bg-surface rounded-[20px] border border-hairline-soft overflow-hidden shadow-card active:opacity-95 transition-opacity"
                >
                  <div className="relative h-44 vt88-hero-gradient flex items-center justify-center overflow-hidden">
                    {featuredThumb ? (
                      <>
                        <img
                          src={featuredThumb}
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
              );
            })()}

            {/* Các nhóm video khác */}
            {grouped.map(([category, list]) => (
              <section key={category} className="space-y-3">
                <h2 className="text-[18px] leading-[1.3] font-bold text-ink tracking-[-0.2px]">
                  {category}
                </h2>
                <div className="space-y-2.5">
                  {list.map((video) => {
                    const thumb = resolveVideoThumbnail(
                      video.video_url,
                      video.thumbnail_url,
                    );
                    return (
                      <button
                        key={video.id}
                        type="button"
                        onClick={() => setActiveVideo(video)}
                        className="w-full text-left bg-surface rounded-[16px] border border-hairline-soft p-3 shadow-card flex items-center gap-3 active:bg-surface-soft transition-colors"
                      >
                        <div className="relative w-24 h-16 rounded-[12px] bg-brand-soft overflow-hidden flex items-center justify-center shrink-0">
                          {thumb ? (
                            <img
                              src={thumb}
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
                    );
                  })}
                </div>
              </section>
            ))}
          </>
        )}
      </div>

      {/* Sheet phát video trực tiếp (hỗ trợ cả YouTube iframe lẫn file MP4/WebM) */}
      <Sheet
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title={activeVideo?.title}
      >
        {activeVideo && (() => {
          const ytId = extractYouTubeId(activeVideo.video_url);
          const openExternal = () => {
            openWebview({ url: activeVideo.video_url }).catch(() => {
              window.open(activeVideo.video_url, "_blank", "noopener,noreferrer");
            });
          };
          return (
            <div className="px-base pb-base space-y-3">
              <div className="rounded-[16px] overflow-hidden bg-black">
                {ytId ? (
                  <iframe
                    key={activeVideo.id}
                    src={getYouTubeEmbedUrl(ytId, { autoplay: true })}
                    title={activeVideo.title}
                    className="w-full aspect-video border-0 block"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <video
                    key={activeVideo.id}
                    src={activeVideo.video_url}
                    poster={activeVideo.thumbnail_url ?? undefined}
                    controls
                    playsInline
                    autoPlay
                    className="w-full max-h-[60vh] object-contain"
                  />
                )}
              </div>
              {activeVideo.description && (
                <p className="text-[13px] leading-[1.5] text-body">
                  {activeVideo.description}
                </p>
              )}
              {ytId && (
                <button
                  type="button"
                  onClick={openExternal}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand active:opacity-75"
                >
                  <ExportSquare size={15} variant="Linear" />
                  <span>Mở trên YouTube</span>
                </button>
              )}
            </div>
          );
        })()}
      </Sheet>
    </Page>
  );
}
