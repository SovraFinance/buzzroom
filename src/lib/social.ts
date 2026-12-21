import { youtubeIdFromUrl } from "@/lib/quiz";

export type SocialPlatform = "YOUTUBE" | "TIKTOK" | "INSTAGRAM";

export interface SocialEntry {
  platform: SocialPlatform;
  contentUrl: string;
}

/**
 * Platform-aware embed/derivation.
 * Only OFFICIAL embed endpoints are produced — no arbitrary embed HTML is accepted
 * or generated anywhere in the app (spec: do not permit unsafe embed HTML).
 */
export function deriveSocialMeta(entry: SocialEntry): {
  embedUrl: string | null;
  videoId: string | null;
  valid: boolean;
  reason?: string;
} {
  const url = entry.contentUrl.trim();
  switch (entry.platform) {
    case "YOUTUBE": {
      const videoId = youtubeIdFromUrl(url);
      if (!videoId) return { embedUrl: null, videoId: null, valid: false, reason: "Not a valid YouTube video URL" };
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        videoId,
        valid: true,
      };
    }
    case "TIKTOK": {
      const m = url.match(/tiktok\.com\/@[\w.\-]+\/video\/(\d{6,25})/i);
      if (!m) return { embedUrl: null, videoId: null, valid: false, reason: "Not a valid TikTok video URL" };
      return {
        embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}`,
        videoId: m[1],
        valid: true,
      };
    }
    case "INSTAGRAM": {
      const p = url.match(/instagram\.com\/(?:p|reel|reels)\/([\w-]{5,20})/i);
      if (!p) return { embedUrl: null, videoId: null, valid: false, reason: "Not a valid Instagram post or reel URL" };
      const kind = /\/reel?s\//i.test(url) ? "reel" : "p";
      return {
        embedUrl: `https://www.instagram.com/${kind}/${p[1]}/embed`,
        videoId: p[1],
        valid: true,
      };
    }
    default:
      return { embedUrl: null, videoId: null, valid: false, reason: "Unknown platform" };
  }
}

/** Verifies the URL belongs to the declared platform's public domain. */
export function isKnownSocialDomain(platform: SocialPlatform, url: string): boolean {
  switch (platform) {
    case "YOUTUBE":
      return /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(url).hostname);
    case "TIKTOK":
      return new URL(url).hostname.endsWith("tiktok.com");
    case "INSTAGRAM":
      return new URL(url).hostname.endsWith("instagram.com");
    default:
      return false;
  }
}
