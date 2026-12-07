import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { GIF_1X1, MEDIA_URLS, MP4_TINY, PNG_1X1 } from "./helpers";

const FIREFOX_EXTENSION_ID = "imtw@x429d.github.io";
const FIREFOX_EXTENSION_UUID = "11111111-2222-3333-4444-555555555555";

interface BidiPending {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
}

interface BidiRemoteValue {
  type: string;
  value?: unknown;
}

function decodeBidiValue(raw: BidiRemoteValue | undefined): unknown {
  if (!raw) {
    return undefined;
  }
  switch (raw.type) {
    case "undefined":
      return undefined;
    case "null":
      return null;
    case "boolean":
    case "number":
    case "string":
      return raw.value;
    case "array":
      return Array.isArray(raw.value)
        ? (raw.value as BidiRemoteValue[]).map(decodeBidiValue)
        : [];
    case "object": {
      if (!Array.isArray(raw.value)) {
        return {};
      }
      const out: Record<string, unknown> = {};
      for (const pair of raw.value as [string, BidiRemoteValue][]) {
        out[pair[0]] = decodeBidiValue(pair[1]);
      }
      return out;
    }
    default:
      return raw.value;
  }
}

export function resolveFirefoxExecutable(): string | null {
  const candidates = [
    process.env.IMTW_E2E_FIREFOX,
    "/Applications/Firefox Developer Edition.app/Contents/MacOS/firefox",
    "/Applications/Firefox.app/Contents/MacOS/firefox",
    "/usr/bin/firefox",
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export class FirefoxBidiSession {
  private readonly ws: WebSocket;
  private readonly proc: ChildProcess;
  private readonly profileDir: string;
  private nextId = 1;
  private readonly pending = new Map<number, BidiPending>();
  private readonly htmlRoutes = new Map<string, string>();
  private readonly interceptedPatterns = new Set<string>();

  private constructor(ws: WebSocket, proc: ChildProcess, profileDir: string) {
    this.ws = ws;
    this.proc = proc;
    this.profileDir = profileDir;

    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data)) as {
        id?: number;
        type?: string;
        error?: string;
        message?: string;
        result?: unknown;
        method?: string;
        params?: Record<string, unknown>;
      };
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.type === "error") {
          entry?.reject(new Error(`${msg.error}: ${msg.message}`));
        } else {
          entry?.resolve(msg.result);
        }
        return;
      }
      if (msg.method === "network.beforeRequestSent" && msg.params) {
        void this.handleBeforeRequest(msg.params);
      }
    });
  }

  static async launch(): Promise<FirefoxBidiSession> {
    const distPath = resolve("dist-firefox");
    if (!existsSync(join(distPath, "manifest.json"))) {
      throw new Error(
        `Missing built Firefox extension at ${distPath}. Run build:firefox first.`,
      );
    }

    const executable = resolveFirefoxExecutable();
    if (!executable) {
      throw new Error(
        "No Firefox executable found. Set IMTW_E2E_FIREFOX or install Firefox Developer Edition.",
      );
    }

    const profileDir = mkdtempSync(join(tmpdir(), "imtw-ff-e2e-"));
    writeFileSync(
      join(profileDir, "user.js"),
      `user_pref("extensions.webextensions.uuids", ${JSON.stringify(
        JSON.stringify({ [FIREFOX_EXTENSION_ID]: FIREFOX_EXTENSION_UUID }),
      )});\n`,
      "utf8",
    );
    const proc = spawn(executable, [
      "--headless",
      "--profile",
      profileDir,
      "--remote-debugging-port=0",
      "--no-remote",
    ]);

    const wsUrl = await new Promise<string>((resolveUrl, rejectUrl) => {
      const timer = setTimeout(
        () => rejectUrl(new Error("Timed out waiting for Firefox BiDi port")),
        15_000,
      );
      proc.stderr?.on("data", (chunk: Buffer) => {
        const match = chunk
          .toString()
          .match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/);
        if (match?.[1]) {
          clearTimeout(timer);
          resolveUrl(match[1]);
        }
      });
      proc.on("exit", (code) => {
        clearTimeout(timer);
        rejectUrl(new Error(`Firefox exited early with code ${code}`));
      });
    });

    const ws = new WebSocket(`${wsUrl}/session`);
    await new Promise<void>((resolveWs, rejectWs) => {
      ws.addEventListener("open", () => resolveWs(), { once: true });
      ws.addEventListener(
        "error",
        () =>
          rejectWs(new Error("WebSocket connection to Firefox BiDi failed")),
        { once: true },
      );
    });

    const session = new FirefoxBidiSession(ws, proc, profileDir);
    await session.send("session.new", { capabilities: {} });
    await session.send("session.subscribe", {
      events: ["network.beforeRequestSent"],
    });
    await session.send("webExtension.install", {
      extensionData: { type: "path", path: distPath },
    });

    for (const mediaUrl of Object.values(MEDIA_URLS)) {
      await session.addIntercept(mediaUrl);
    }

    return session;
  }

  private send<T = unknown>(
    method: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolvePromise, rejectPromise) => {
      this.pending.set(id, {
        resolve: resolvePromise as (value: unknown) => void,
        reject: rejectPromise,
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  private async addIntercept(url: string): Promise<void> {
    if (this.interceptedPatterns.has(url)) {
      return;
    }
    this.interceptedPatterns.add(url);
    await this.send("network.addIntercept", {
      phases: ["beforeRequestSent"],
      urlPatterns: [{ type: "string", pattern: url }],
    });
  }

  private async handleBeforeRequest(
    params: Record<string, unknown>,
  ): Promise<void> {
    if (!params.isBlocked) {
      return;
    }
    const req = params.request as { request: string; url: string };
    const requestId = req.request;
    const url = req.url;

    const html = this.htmlRoutes.get(url);
    if (html !== undefined) {
      await this.send("network.provideResponse", {
        request: requestId,
        statusCode: 200,
        reasonPhrase: "OK",
        headers: [
          {
            name: "content-type",
            value: { type: "string", value: "text/html; charset=utf-8" },
          },
        ],
        body: { type: "string", value: html },
      });
      return;
    }

    if (url === MEDIA_URLS.png) {
      await this.provideBinary(requestId, "image/png", PNG_1X1);
      return;
    }
    if (url === MEDIA_URLS.gif) {
      await this.provideBinary(requestId, "image/gif", GIF_1X1);
      return;
    }
    if (url === MEDIA_URLS.mp4) {
      await this.provideBinary(requestId, "video/mp4", MP4_TINY);
      return;
    }
    if (url === MEDIA_URLS.brokenPng) {
      await this.send("network.provideResponse", {
        request: requestId,
        statusCode: 404,
        reasonPhrase: "Not Found",
        headers: [
          {
            name: "content-type",
            value: { type: "string", value: "text/plain" },
          },
        ],
        body: { type: "string", value: "Not Found" },
      });
      return;
    }

    await this.send("network.continueRequest", { request: requestId });
  }

  private async provideBinary(
    requestId: string,
    contentType: string,
    buf: Buffer,
  ): Promise<void> {
    await this.send("network.provideResponse", {
      request: requestId,
      statusCode: 200,
      reasonPhrase: "OK",
      headers: [
        { name: "content-type", value: { type: "string", value: contentType } },
      ],
      body: { type: "base64", value: buf.toString("base64") },
    });
  }

  async setHtmlRoute(url: string, html: string): Promise<void> {
    this.htmlRoutes.set(url, html);
    await this.addIntercept(url);
  }

  async newTab(): Promise<string> {
    const res = await this.send<{ context: string }>("browsingContext.create", {
      type: "tab",
    });
    return res.context;
  }

  async closeTab(context: string): Promise<void> {
    await this.send("browsingContext.close", { context });
  }

  async navigate(context: string, url: string): Promise<void> {
    await this.send("browsingContext.navigate", {
      context,
      url,
      wait: "complete",
    });
  }

  async getChildContext(parentContext: string): Promise<string | null> {
    const tree = await this.send<{
      contexts: {
        context: string;
        children?: { context: string }[];
      }[];
    }>("browsingContext.getTree", { root: parentContext });
    return tree.contexts[0]?.children?.[0]?.context ?? null;
  }

  async evaluate<T = unknown>(context: string, expression: string): Promise<T> {
    const res = await this.send<{
      type: string;
      result?: BidiRemoteValue;
      exceptionDetails?: { text: string };
    }>("script.evaluate", {
      expression,
      target: { context },
      awaitPromise: false,
    });
    if (res.type === "exception") {
      throw new Error(res.exceptionDetails?.text ?? "Script evaluation error");
    }
    return decodeBidiValue(res.result) as T;
  }

  async waitFor<T = unknown>(
    context: string,
    expression: string,
    timeoutMs = 8000,
  ): Promise<T> {
    const deadline = Date.now() + timeoutMs;
    let lastError: unknown;
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate<T>(context, expression);
        if (value) {
          return value;
        }
      } catch (err) {
        lastError = err;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(
      `Timed out waiting for expression (${timeoutMs}ms): ${expression}${lastError ? ` (${String(lastError)})` : ""}`,
    );
  }

  async getExtensionManifestUuid(): Promise<string> {
    return FIREFOX_EXTENSION_UUID;
  }

  async close(): Promise<void> {
    this.ws.close();
    this.proc.kill();
    rmSync(this.profileDir, { recursive: true, force: true });
  }
}
