import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../src/core/settings";
import { extractImageMatches, resolveImageUrl } from "../src/core/url-parser";

describe("resolveImageUrl", () => {
  it("accepts direct https image extensions", () => {
    const match = resolveImageUrl("https://i.imgur.com/cat123.png");
    expect(match).toEqual({
      originalUrl: "https://i.imgur.com/cat123.png",
      imageUrl: "https://i.imgur.com/cat123.png",
      isAnimated: false,
      mediaType: "image",
    });
    expect(
      resolveImageUrl("https://cdn.example.com/PIC.PNG?w=400")?.mediaType,
    ).toBe("image");
    expect(resolveImageUrl("https://cdn.example.com/photo.jfif")).toEqual({
      originalUrl: "https://cdn.example.com/photo.jfif",
      imageUrl: "https://cdn.example.com/photo.jfif",
      isAnimated: false,
      mediaType: "image",
    });
    expect(
      resolveImageUrl("https://cdn.example.com/PHOTO.JFIF?size=orig")
        ?.mediaType,
    ).toBe("image");
  });

  it("strips trailing punctuation from chat URLs", () => {
    const match = resolveImageUrl("https://cdn.example.com/pic.webp),");
    expect(match?.imageUrl).toBe("https://cdn.example.com/pic.webp");
  });

  it("rejects non-https and unsafe schemes", () => {
    expect(resolveImageUrl("http://example.com/pic.png")).toBeNull();
    expect(resolveImageUrl("javascript:alert(1)")).toBeNull();
    expect(resolveImageUrl("data:image/png;base64,AAA")).toBeNull();
  });

  it("respects allowAnimated flag for gif URLs", () => {
    expect(resolveImageUrl("https://example.com/dance.gif", false)).toBeNull();
    expect(
      resolveImageUrl("https://example.com/dance.gif", true)?.isAnimated,
    ).toBe(true);
  });

  it("supports direct https mp4 video URLs and respects allowAnimated", () => {
    const match = resolveImageUrl("https://cdn.example.com/clip.mp4?tag=1");
    expect(match).toEqual({
      originalUrl: "https://cdn.example.com/clip.mp4?tag=1",
      imageUrl: "https://cdn.example.com/clip.mp4?tag=1",
      isAnimated: true,
      mediaType: "video",
    });
    expect(resolveImageUrl("https://cdn.example.com/CLIP.MP4")?.mediaType).toBe(
      "video",
    );
    expect(
      resolveImageUrl("https://cdn.example.com/clip.mp4", false),
    ).toBeNull();
    expect(resolveImageUrl("http://cdn.example.com/clip.mp4")).toBeNull();
  });

  it("supports pbs.twimg.com media URLs with format param", () => {
    const match = resolveImageUrl(
      "https://pbs.twimg.com/media/AbCdEfG?format=jpg&name=large",
    );
    expect(match?.imageUrl).toBe(
      "https://pbs.twimg.com/media/AbCdEfG?format=jpg&name=large",
    );
    expect(match?.mediaType).toBe("image");
    expect(
      resolveImageUrl("https://pbs.twimg.com/media/AbCdEfG?format=png")
        ?.mediaType,
    ).toBe("image");
  });

  it("unwraps https target media URLs from youtube.com/redirect links", () => {
    const redirectedPng =
      "https://www.youtube.com/redirect?event=live_chat&redir_token=abc&q=https%3A%2F%2Fi.imgur.com%2Fdemo.png";
    expect(resolveImageUrl(redirectedPng)).toEqual({
      originalUrl: "https://i.imgur.com/demo.png",
      imageUrl: "https://i.imgur.com/demo.png",
      isAnimated: false,
      mediaType: "image",
    });

    const redirectedGif =
      "https://youtube.com/redirect?event=live_chat&q=https%3A%2F%2Fcdn.example.com%2Fdance.gif";
    expect(resolveImageUrl(redirectedGif, false)).toBeNull();
    expect(resolveImageUrl(redirectedGif, true)?.isAnimated).toBe(true);

    const insecureTarget =
      "https://www.youtube.com/redirect?event=live_chat&q=http%3A%2F%2Fexample.com%2Fpic.png";
    expect(resolveImageUrl(insecureTarget)).toBeNull();

    const nestedRedirect =
      "https://www.youtube.com/redirect?event=live_chat&q=https%3A%2F%2Fwww.youtube.com%2Fredirect%3Fq%3Dhttps%253A%252F%252Fi.imgur.com%252Fdemo.png";
    expect(resolveImageUrl(nestedRedirect)).toBeNull();
  });
});

describe("extractImageMatches", () => {
  it("deduplicates identical image URLs across link and text candidates", () => {
    const matches = extractImageMatches([
      "https://i.imgur.com/test.jpg",
      "look at https://i.imgur.com/test.jpg and https://i.imgur.com/two.png!",
    ]);
    expect(matches).toHaveLength(2);
    expect(matches.map((m) => m.imageUrl)).toEqual([
      "https://i.imgur.com/test.jpg",
      "https://i.imgur.com/two.png",
    ]);
  });

  it("caps extracted matches when maxMatches is provided", () => {
    const matches = extractImageMatches(
      [
        "https://a.com/1.png https://a.com/2.png https://a.com/3.png https://a.com/4.png https://a.com/5.png",
      ],
      true,
      4,
    );
    expect(matches).toHaveLength(4);
  });
});

describe("sanitizeSettings", () => {
  it("clamps dimensions and restores defaults for invalid fields", () => {
    expect(
      sanitizeSettings({
        maxWidthPx: 9999,
        maxHeightPx: 10,
        hideLinks: false,
      }),
    ).toEqual({
      ...DEFAULT_SETTINGS,
      maxWidthPx: 800,
      maxHeightPx: 80,
      hideLinks: false,
    });
  });
});
