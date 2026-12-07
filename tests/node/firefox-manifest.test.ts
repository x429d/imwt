import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFirefoxDist,
  FIREFOX_GECKO_ID,
  FIREFOX_MIN_VERSION,
  toFirefoxManifest,
} from "../../scripts/build-firefox";

describe("Firefox manifest builder", () => {
  it("adds gecko browser_specific_settings without mutating source manifest", () => {
    const base = {
      manifest_version: 3,
      name: "__MSG_extName__",
      version: "0.3.0",
      permissions: ["storage"],
      host_permissions: ["https://www.twitch.tv/*"],
    };

    const result = toFirefoxManifest(base);

    expect(base).not.toHaveProperty("browser_specific_settings");
    expect(result.manifest_version).toBe(3);
    expect(result.permissions).toEqual(["storage"]);
    expect(result.host_permissions).toEqual(["https://www.twitch.tv/*"]);
    expect(result.browser_specific_settings).toEqual({
      gecko: {
        id: FIREFOX_GECKO_ID,
        strict_min_version: FIREFOX_MIN_VERSION,
        data_collection_permissions: {
          required: ["none"],
        },
      },
    });
  });

  it("builds dist-firefox directory from built dist", () => {
    const root = mkdtempSync(join(tmpdir(), "imtw-ff-test-"));
    try {
      const srcDir = join(root, "dist");
      const outDir = join(root, "dist-firefox");
      const nested = join(srcDir, "icons");
      mkdirSync(nested, { recursive: true });
      writeFileSync(
        join(srcDir, "manifest.json"),
        JSON.stringify({ manifest_version: 3, name: "imtw", version: "0.3.0" }),
      );
      writeFileSync(join(srcDir, "content.js"), "console.log('ok');");
      writeFileSync(join(nested, "icon16.png"), "png");

      buildFirefoxDist(srcDir, outDir);

      expect(existsSync(join(outDir, "content.js"))).toBe(true);
      expect(existsSync(join(outDir, "icons", "icon16.png"))).toBe(true);
      const outManifest = JSON.parse(
        readFileSync(join(outDir, "manifest.json"), "utf8"),
      ) as {
        browser_specific_settings?: { gecko?: { id?: string } };
      };
      expect(outManifest.browser_specific_settings?.gecko?.id).toBe(
        FIREFOX_GECKO_ID,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws when source manifest.json is missing", () => {
    const root = mkdtempSync(join(tmpdir(), "imtw-ff-missing-"));
    try {
      expect(() =>
        buildFirefoxDist(join(root, "missing"), join(root, "out")),
      ).toThrow(/Missing built extension/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
