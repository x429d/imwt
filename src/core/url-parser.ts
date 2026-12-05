export interface ImageMatch {
  originalUrl: string;
  imageUrl: string;
  isAnimated: boolean;
}

const DIRECT_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".avif",
]);

const TWITTER_FORMATS = new Set(["png", "jpg", "jpeg", "webp"]);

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

export function resolveImageUrl(
  rawUrl: string,
  allowAnimated = true,
): ImageMatch | null {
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

  const ext = getPathExtension(parsed.pathname);
  if (DIRECT_EXTENSIONS.has(ext)) {
    const isAnimated = ext === ".gif";
    if (isAnimated && !allowAnimated) {
      return null;
    }
    return {
      originalUrl: cleaned,
      imageUrl: parsed.toString(),
      isAnimated,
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
      };
    }
  }

  return null;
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
