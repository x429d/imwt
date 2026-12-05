import { describe, expect, it } from "vitest";
import {
  clearAllPreviews,
  renderMessagePreviews,
} from "../src/content/renderer";
import { DEFAULT_SETTINGS } from "../src/core/settings";

describe("renderMessagePreviews", () => {
  it("renders preview image for a linked image in a chat message and opens lightbox on click", () => {
    document.body.innerHTML = `
      <div class="chat-line__message">
        <a href="https://i.imgur.com/demo.png">https://i.imgur.com/demo.png</a>
      </div>
    `;

    const msg = document.querySelector(".chat-line__message");
    expect(msg).not.toBeNull();
    if (!msg) return;

    const renderedCount = renderMessagePreviews(msg, DEFAULT_SETTINGS);
    expect(renderedCount).toBe(1);

    const img = msg.querySelector<HTMLImageElement>("img.imtw-preview-image");
    expect(img?.src).toBe("https://i.imgur.com/demo.png");
    expect(img?.referrerPolicy).toBe("no-referrer");

    // Re-running on same message must not duplicate previews
    expect(renderMessagePreviews(msg, DEFAULT_SETTINGS)).toBe(0);

    const button = msg.querySelector<HTMLButtonElement>(
      "button.imtw-preview-button",
    );
    button?.click();
    expect(document.getElementById("imtw-lightbox")).not.toBeNull();

    clearAllPreviews(document);
    expect(msg.querySelector(".imtw-preview-list")).toBeNull();
  });
});
