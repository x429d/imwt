import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type BrowserContext, chromium, type Page } from "playwright-core";

export const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

export const GIF_1X1 = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

export const MP4_TINY = Buffer.from(
  "AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANdbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAAHgAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAod0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAB4AAAEAAABAAAAAAH/bWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAyAAAABgBVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABqm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAWpzdGJsAAAAvnN0c2QAAAAAAAAAAQAAAK5hdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2My4yNC4xMDAgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAANGF2Y0MBZAAK/+EAF2dkAAqs2V7ARAAAAwAEAAADAMg8SJZYAQAGaOvjyyLA/fj4AAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAMAwAAAAAAAAABhzdHRzAAAAAAAAAAEAAAADAAACAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAKGN0dHMAAAAAAAAAAwAAAAEAAAQAAAAAAQAABgAAAAABAAACAAAAABxzdHNjAAAAAAAAAAEAAAABAAAAAwAAAAEAAAAgc3RzegAAAAAAAAAAAAAAAwAAAsoAAAAMAAAADAAAABRzdGNvAAAAAAAAAAEAAAONAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2My4xNi4xMDAAAAAIZnJlZQAAAuptZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NSByMzIyMiBiMzU2MDVhIC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyNSAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0zIGJfcHlyYW1pZD0yIGJfYWRhcHQ9MSBiX2JpYXM9MCBkaXJlY3Q9MSB3ZWlnaHRiPTEgb3Blbl9nb3A9MCB3ZWlnaHRwPTIga2V5aW50PTI1MCBrZXlpbnRfbWluPTI1IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAAFGWIhAAz//7fMvgU1oUOdEIzZHS/AAAACEGaImxCv/7AAAAACAGeQXkK/8SB",
  "base64",
);

export const MEDIA_URLS = {
  png: "https://cdn.e2e.test/pic.png",
  gif: "https://cdn.e2e.test/anim.gif",
  mp4: "https://cdn.e2e.test/clip.mp4",
  brokenPng: "https://cdn.e2e.test/broken.png",
} as const;

function resolveBrowserExecutable(): string {
  const fromEnv = process.env.IMTW_E2E_BROWSER;
  const candidates = [
    fromEnv,
    "/Applications/Helium.app/Contents/MacOS/Helium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `No Chromium/Helium browser found. Checked: ${candidates.join(", ")}. Set IMTW_E2E_BROWSER.`,
  );
}

export interface ExtensionBrowserSession {
  context: BrowserContext;
  close: () => Promise<void>;
}

export async function launchExtensionBrowser(): Promise<ExtensionBrowserSession> {
  const distPath = resolve("dist");
  if (!existsSync(join(distPath, "manifest.json"))) {
    throw new Error(`Missing built extension at ${distPath}. Run build first.`);
  }

  const userDataDir = mkdtempSync(join(tmpdir(), "imtw-e2e-"));
  const executablePath = resolveBrowserExecutable();

  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath,
    headless: true,
    args: [
      "--headless=new",
      `--disable-extensions-except=${distPath}`,
      `--load-extension=${distPath}`,
      "--no-first-run",
      "--no-default-browser-check",
    ],
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  // Helium bundles uBlock Origin, which reloads the first https:// page once its
  // filter engine finishes initializing on a fresh profile. Absorb that once here,
  // and keep this anchor page on about:blank so the context never hits 0 pages.
  const warmupPage = context.pages()[0] ?? (await context.newPage());
  await warmupPage.route("https://warmup.e2e.test/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><html><body>warmup</body></html>",
    });
  });
  let navCount = 0;
  const secondNav = new Promise<void>((resolveNav) => {
    const timer = setTimeout(resolveNav, 2000);
    warmupPage.on("framenavigated", () => {
      navCount += 1;
      if (navCount >= 2) {
        clearTimeout(timer);
        resolveNav();
      }
    });
  });
  await warmupPage.goto("https://warmup.e2e.test/", {
    waitUntil: "domcontentloaded",
  });
  await secondNav;
  await warmupPage.goto("about:blank");

  return {
    context,
    close: async () => {
      await context.close();
      rmSync(userDataDir, { recursive: true, force: true });
    },
  };
}

export async function getExtensionId(context: BrowserContext): Promise<string> {
  const page = await context.newPage();
  try {
    await page.goto("chrome://extensions", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => {
        const manager = document.querySelector("extensions-manager");
        const itemList = manager?.shadowRoot?.querySelector(
          "extensions-item-list",
        );
        const items = itemList?.shadowRoot?.querySelectorAll("extensions-item");
        return Boolean(items && items.length > 0);
      },
      { timeout: 5000 },
    );
    const extId = await page.evaluate(() => {
      const manager = document.querySelector("extensions-manager");
      const itemList = manager?.shadowRoot?.querySelector(
        "extensions-item-list",
      );
      const items = itemList?.shadowRoot?.querySelectorAll("extensions-item");
      if (!items) {
        return null;
      }
      for (const item of items) {
        const name =
          item.shadowRoot?.querySelector("#name")?.textContent?.trim() ?? "";
        const id = item.getAttribute("id");
        if (id && name.toLowerCase().includes("imtw")) {
          return id;
        }
      }
      return null;
    });
    if (!extId) {
      throw new Error(
        "Could not resolve extension ID from chrome://extensions",
      );
    }
    return extId;
  } finally {
    await page.close();
  }
}

export async function mockMediaRoutes(page: Page): Promise<void> {
  await page.route("https://cdn.e2e.test/**", async (route) => {
    const url = route.request().url();
    if (url.endsWith("/pic.png")) {
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        body: PNG_1X1,
      });
      return;
    }
    if (url.endsWith("/anim.gif")) {
      await route.fulfill({
        status: 200,
        contentType: "image/gif",
        body: GIF_1X1,
      });
      return;
    }
    if (url.endsWith("/clip.mp4")) {
      await route.fulfill({
        status: 200,
        contentType: "video/mp4",
        body: MP4_TINY,
      });
      return;
    }
    await route.fulfill({ status: 404, body: "Not Found" });
  });
}

export async function mountSitePage(
  context: BrowserContext,
  pageUrl: string,
  html: string,
): Promise<Page> {
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  await mockMediaRoutes(page);
  await page.route(pageUrl, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: html,
    });
  });

  await page.goto(pageUrl, { waitUntil: "domcontentloaded" });
  return page;
}
