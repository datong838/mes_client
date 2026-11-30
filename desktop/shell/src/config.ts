/**
 * Shell configuration resolution.
 *
 * Contract with T-D1-shell: the renderer URL is provided via the
 * MES_RENDERER_URL environment variable. This module validates it and
 * exposes a typed, immutable config object.
 */

export interface ShellConfig {
  /** Absolute http(s) URL of the renderer dev server / app. */
  readonly rendererUrl: string;
  /** Whether the renderer URL points at a local dev server. */
  readonly isDev: boolean;
}

export const DEFAULT_RENDERER_URL = "http://localhost:5173";

export type ConfigErrorCode = "INVALID_RENDERER_URL";

export class ConfigError extends Error {
  public readonly code: ConfigErrorCode;

  constructor(code: ConfigErrorCode, message: string) {
    super(message);
    this.name = "ConfigError";
    this.code = code;
  }
}

function isLocalHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/**
 * Parse and validate a renderer URL string.
 * Throws ConfigError("INVALID_RENDERER_URL") on malformed input.
 */
export function parseRendererUrl(raw: string): ShellConfig {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new ConfigError("INVALID_RENDERER_URL", "renderer URL must not be empty");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ConfigError("INVALID_RENDERER_URL", `renderer URL is not a valid URL: ${trimmed}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ConfigError(
      "INVALID_RENDERER_URL",
      `renderer URL must use http or https, got: ${parsed.protocol}`,
    );
  }

  return {
    rendererUrl: parsed.toString(),
    isDev: isLocalHost(parsed.hostname),
  };
}

/**
 * Resolve shell config from an environment map.
 * Falls back to DEFAULT_RENDERER_URL when MES_RENDERER_URL is unset.
 */
export function resolveConfig(env: NodeJS.ProcessEnv): ShellConfig {
  const raw = env.MES_RENDERER_URL;
  if (raw === undefined || raw.trim().length === 0) {
    return parseRendererUrl(DEFAULT_RENDERER_URL);
  }
  return parseRendererUrl(raw);
}
