/**
 * Tách YouTube video ID từ mọi định dạng link phổ biến:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 */
export function extractYouTubeId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);

  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = segments[0] ?? null;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    if (parsed.pathname === "/watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      segments.length >= 2 &&
      ["embed", "shorts", "live", "v"].includes(segments[0].toLowerCase())
    ) {
      candidate = segments[1];
    }
  }

  if (!candidate) return null;
  const clean = candidate.trim();
  return /^[a-zA-Z0-9_-]{11}$/.test(clean) ? clean : null;
}

export function getYouTubeEmbedUrl(
  videoId: string,
  options?: { autoplay?: boolean },
): string {
  const params = new URLSearchParams({
    rel: "0",
    playsinline: "1",
    modestbranding: "1",
  });
  if (options?.autoplay) {
    params.set("autoplay", "1");
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function resolveVideoThumbnail(
  videoUrl?: string | null,
  thumbnailUrl?: string | null,
): string | null {
  if (thumbnailUrl?.trim()) return thumbnailUrl.trim();
  const ytId = extractYouTubeId(videoUrl);
  return ytId ? getYouTubeThumbnailUrl(ytId) : null;
}
