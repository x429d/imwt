export type MediaType = "image" | "video";

export interface ImageMatch {
  originalUrl: string;
  imageUrl: string;
  isAnimated: boolean;
  mediaType: MediaType;
}

const DIRECT_IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".jfif",
  ".webp",
  ".gif",
  ".avif",
]);

const DIRECT_VIDEO_EXTENSIONS = new Set([".mp4"]);

const TWITTER_FORMATS = new Set(["png", "jpg", "jpeg", "webp"]);
const YOUTUBE_REDIRECT_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "m.youtube.com",
]);

const URL_REGEX = /https:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const HTTPS_PREFIX_REGEX = /^https:\/\//i;
const HAS_HTTPS_REGEX = /https:\/\//i;
const TRAILING_PUNCT_REGEX = /[),.!?:;'"]+$/;

function trimTrailingPunctuation(raw: string): string {
  return raw.replace(TRAILING_PUNCT_REGEX, "");
}

function getPathExtension(pathname: string): string {
  const lastSegment = pathname.split("/").pop() ?? "";
  const dotIndex = lastSegment.lastIndexOf(".");
  if (dotIndex <= 0) {
    return "";
  }
  return lastSegment.slice(dotIndex).toLowerCase();
}

function parseSafeHttpsUrl(rawUrl: string): {
  cleaned: string;
  parsed: URL;
} | null {
  const cleaned = trimTrailingPunctuation(rawUrl.trim());
  if (!cleaned || !HTTPS_PREFIX_REGEX.test(cleaned)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  return { cleaned, parsed };
}

function resolveDirectMediaUrl(
  parsed: URL,
  cleaned: string,
  allowAnimated: boolean,
): ImageMatch | null {
  const ext = getPathExtension(parsed.pathname);
  const isImage = DIRECT_IMAGE_EXTENSIONS.has(ext);
  const isVideo = DIRECT_VIDEO_EXTENSIONS.has(ext);
  if (isImage || isVideo) {
    const isAnimated = ext === ".gif" || isVideo;
    if (isAnimated && !allowAnimated) {
      return null;
    }
    return {
      originalUrl: cleaned,
      imageUrl: parsed.toString(),
      isAnimated,
      mediaType: isVideo ? "video" : "image",
    };
  }

  if (
    parsed.hostname === "pbs.twimg.com" &&
    parsed.pathname.startsWith("/media/")
  ) {
    const format = parsed.searchParams.get("format")?.toLowerCase() ?? "";
    if (TWITTER_FORMATS.has(format)) {
      return {
        originalUrl: cleaned,
        imageUrl: parsed.toString(),
        isAnimated: false,
        mediaType: "image",
      };
    }
  }

  return null;
}

export function resolveImageUrl(
  rawUrl: string,
  allowAnimated = true,
): ImageMatch | null {
  const direct = parseSafeHttpsUrl(rawUrl);
  if (!direct) {
    return null;
  }

  if (
    YOUTUBE_REDIRECT_HOSTS.has(direct.parsed.hostname) &&
    direct.parsed.pathname === "/redirect"
  ) {
    const targetRaw = direct.parsed.searchParams.get("q");
    if (!targetRaw) {
      return null;
    }
    const target = parseSafeHttpsUrl(targetRaw);
    if (!target) {
      return null;
    }
    return resolveDirectMediaUrl(target.parsed, target.cleaned, allowAnimated);
  }

  return resolveDirectMediaUrl(direct.parsed, direct.cleaned, allowAnimated);
}

export function extractImageMatches(
  candidates: readonly string[],
  allowAnimated = true,
  maxMatches = Number.POSITIVE_INFINITY,
): ImageMatch[] {
  const seen = new Set<string>();
  const matches: ImageMatch[] = [];

  for (const candidate of candidates) {
    if (!HAS_HTTPS_REGEX.test(candidate)) {
      continue;
    }
    const urls = candidate.match(URL_REGEX) ?? [];
    for (const url of urls) {
      const resolved = resolveImageUrl(url, allowAnimated);
      if (resolved && !seen.has(resolved.imageUrl)) {
        seen.add(resolved.imageUrl);
        matches.push(resolved);
        if (matches.length >= maxMatches) {
          return matches;
        }
      }
    }
  }

  return matches;
}
