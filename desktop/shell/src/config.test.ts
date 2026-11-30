import { describe, expect, it } from "vitest";
import {
  ConfigError,
  DEFAULT_RENDERER_URL,
  parseRendererUrl,
  resolveConfig,
} from "./config.js";

describe("parseRendererUrl", () => {
  it("accepts a valid http URL and marks localhost as dev", () => {
    const cfg = parseRendererUrl("http://localhost:5173/");
    expect(cfg.rendererUrl).toBe("http://localhost:5173/");
    expect(cfg.isDev).toBe(true);
  });

  it("rejects malformed / non-http URLs with INVALID_RENDERER_URL", () => {
    expect(() => parseRendererUrl("not a url")).toThrowError(ConfigError);
    try {
      parseRendererUrl("ftp://example.com");
      throw new Error("expected throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ConfigError);
      expect((err as ConfigError).code).toBe("INVALID_RENDERER_URL");
    }
  });

  it("is deterministic for repeated identical input (idempotent)", () => {
    const a = parseRendererUrl("https://mes.example.com/app");
    const b = parseRendererUrl("https://mes.example.com/app");
    expect(a).toEqual(b);
    expect(a.isDev).toBe(false);
  });
});

describe("resolveConfig", () => {
  it("uses MES_RENDERER_URL when present", () => {
    const cfg = resolveConfig({ MES_RENDERER_URL: "http://127.0.0.1:6006" });
    expect(cfg.rendererUrl).toBe("http://127.0.0.1:6006/");
    expect(cfg.isDev).toBe(true);
  });

  it("falls back to the default when unset or blank", () => {
    expect(resolveConfig({}).rendererUrl).toBe(new URL(DEFAULT_RENDERER_URL).toString());
    expect(resolveConfig({ MES_RENDERER_URL: "   " }).rendererUrl).toBe(
      new URL(DEFAULT_RENDERER_URL).toString(),
    );
  });

  it("throws on an invalid MES_RENDERER_URL", () => {
    expect(() => resolveConfig({ MES_RENDERER_URL: "::::" })).toThrowError(ConfigError);
  });
});
