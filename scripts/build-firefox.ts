import {
  cpSync,
  existsSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const FIREFOX_GECKO_ID = "imtw@x429d.github.io";
export const FIREFOX_MIN_VERSION = "142.0";

export interface FirefoxManifest extends Record<string, unknown> {
  manifest_version?: number;
  permissions?: string[];
  host_permissions?: string[];
  browser_specific_settings?: Record<string, unknown> & {
    gecko?: {
      id: string;
      strict_min_version: string;
      data_collection_permissions: {
        required: string[];
      };
    };
  };
}

/**
 * Return a copy of the Chromium MV3 manifest enriched with Firefox Gecko metadata.
 */
export function toFirefoxManifest(manifest: FirefoxManifest): FirefoxManifest {
  const existingBss =
    typeof manifest.browser_specific_settings === "object" &&
    manifest.browser_specific_settings !== null
      ? manifest.browser_specific_settings
      : {};

  return {
    ...manifest,
    browser_specific_settings: {
      ...existingBss,
      gecko: {
        id: FIREFOX_GECKO_ID,
        strict_min_version: FIREFOX_MIN_VERSION,
        data_collection_permissions: {
          required: ["none"],
        },
      },
    },
  };
}

/**
 * Copy built Chromium dist/ into dist-firefox/ and patch manifest.json for Firefox.
 */
export function buildFirefoxDist(
  srcDir = resolve("dist"),
  outDir = resolve("dist-firefox"),
): void {
  const srcManifestPath = join(srcDir, "manifest.json");
  if (!existsSync(srcManifestPath)) {
    throw new Error(
      `Missing built extension at ${srcManifestPath}. Run build first.`,
    );
  }

  rmSync(outDir, { recursive: true, force: true });
  cpSync(srcDir, outDir, { recursive: true });

  const manifest = JSON.parse(readFileSync(srcManifestPath, "utf8")) as Record<
    string,
    unknown
  >;
  const firefoxManifest = toFirefoxManifest(manifest);
  writeFileSync(
    join(outDir, "manifest.json"),
    `${JSON.stringify(firefoxManifest, null, 2)}\n`,
    "utf8",
  );
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1] as string).href;

if (isEntrypoint) {
  buildFirefoxDist();
  console.log("Built Firefox extension in dist-firefox/");
}
