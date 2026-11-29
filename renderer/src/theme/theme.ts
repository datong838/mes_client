/**
 * T-D2 design tokens / theme module for the desktop renderer.
 *
 * Provides a typed view over the CSS custom properties declared in tokens.css,
 * theme resolution (light / dark / high-contrast / system), persistence and
 * application to the DOM. Pure logic is separated from DOM access so it can be
 * unit tested under Node.
 */

export type ThemeName = 'light' | 'dark' | 'high-contrast';
export type ThemePreference = ThemeName | 'system';

export const THEME_NAMES: readonly ThemeName[] = ['light', 'dark', 'high-contrast'];
export const THEME_PREFERENCES: readonly ThemePreference[] = [
  'light',
  'dark',
  'high-contrast',
  'system',
];

export const THEME_STORAGE_KEY = 'tnet.theme.preference';
export const THEME_ATTRIBUTE = 'data-theme';

export type ThemeErrorCode =
  | 'E_INVALID_THEME'
  | 'E_INVALID_PREFERENCE'
  | 'E_STORAGE_UNAVAILABLE';

export interface ThemeError {
  readonly ok: false;
  readonly code: ThemeErrorCode;
  readonly message: string;
}

export interface ThemeOk<T> {
  readonly ok: true;
  readonly value: T;
}

export type ThemeResult<T> = ThemeOk<T> | ThemeError;

function ok<T>(value: T): ThemeOk<T> {
  return { ok: true, value };
}

function fail(code: ThemeErrorCode, message: string): ThemeError {
  return { ok: false, code, message };
}

/** Token groups mirrored from tokens.css. */
export interface ThemeTokens {
  readonly color: {
    readonly brand: Readonly<Record<string, string>>;
    readonly neutral: Readonly<Record<string, string>>;
    readonly success: string;
    readonly warning: string;
    readonly danger: string;
    readonly info: string;
    readonly bg: string;
    readonly surface: string;
    readonly surfaceRaised: string;
    readonly border: string;
    readonly text: string;
    readonly textMuted: string;
    readonly textInverse: string;
    readonly accent: string;
    readonly accentHover: string;
  };
  readonly space: Readonly<Record<string, string>>;
  readonly radius: Readonly<Record<string, string>>;
  readonly font: {
    readonly familySans: string;
    readonly familyMono: string;
    readonly size: Readonly<Record<string, string>>;
    readonly weight: Readonly<Record<string, string>>;
    readonly lineHeight: Readonly<Record<string, string>>;
  };
  readonly shadow: Readonly<Record<string, string>>;
  readonly motion: {
    readonly duration: Readonly<Record<string, string>>;
    readonly easingStandard: string;
  };
  readonly layout: {
    readonly railWidth: string;
    readonly railWidthExpanded: string;
    readonly railIconSize: string;
    readonly railItemSize: string;
    readonly railGap: string;
    readonly titlebarHeight: string;
    readonly zRail: string;
    readonly zOverlay: string;
  };
}

/** Canonical token map: CSS variable name -> value reference. */
export const TOKENS: ThemeTokens = {
  color: {
    brand: {
      '50': 'var(--tnet-color-brand-50)',
      '100': 'var(--tnet-color-brand-100)',
      '200': 'var(--tnet-color-brand-200)',
      '300': 'var(--tnet-color-brand-300)',
      '400': 'var(--tnet-color-brand-400)',
      '500': 'var(--tnet-color-brand-500)',
      '600': 'var(--tnet-color-brand-600)',
      '700': 'var(--tnet-color-brand-700)',
      '800': 'var(--tnet-color-brand-800)',
      '900': 'var(--tnet-color-brand-900)',
    },
    neutral: {
      '0': 'var(--tnet-color-neutral-0)',
      '50': 'var(--tnet-color-neutral-50)',
      '100': 'var(--tnet-color-neutral-100)',
      '200': 'var(--tnet-color-neutral-200)',
      '300': 'var(--tnet-color-neutral-300)',
      '400': 'var(--tnet-color-neutral-400)',
      '500': 'var(--tnet-color-neutral-500)',
      '600': 'var(--tnet-color-neutral-600)',
      '700': 'var(--tnet-color-neutral-700)',
      '800': 'var(--tnet-color-neutral-800)',
      '900': 'var(--tnet-color-neutral-900)',
    },
    success: 'var(--tnet-color-success)',
    warning: 'var(--tnet-color-warning)',
    danger: 'var(--tnet-color-danger)',
    info: 'var(--tnet-color-info)',
    bg: 'var(--tnet-color-bg)',
    surface: 'var(--tnet-color-surface)',
    surfaceRaised: 'var(--tnet-color-surface-raised)',
    border: 'var(--tnet-color-border)',
    text: 'var(--tnet-color-text)',
    textMuted: 'var(--tnet-color-text-muted)',
    textInverse: 'var(--tnet-color-text-inverse)',
    accent: 'var(--tnet-color-accent)',
    accentHover: 'var(--tnet-color-accent-hover)',
  },
  space: {
    '0': 'var(--tnet-space-0)',
    '1': 'var(--tnet-space-1)',
    '2': 'var(--tnet-space-2)',
    '3': 'var(--tnet-space-3)',
    '4': 'var(--tnet-space-4)',
    '5': 'var(--tnet-space-5)',
    '6': 'var(--tnet-space-6)',
    '8': 'var(--tnet-space-8)',
    '10': 'var(--tnet-space-10)',
    '12': 'var(--tnet-space-12)',
  },
  radius: {
    none: 'var(--tnet-radius-none)',
    sm: 'var(--tnet-radius-sm)',
    md: 'var(--tnet-radius-md)',
    lg: 'var(--tnet-radius-lg)',
    full: 'var(--tnet-radius-full)',
  },
  font: {
    familySans: 'var(--tnet-font-family-sans)',
    familyMono: 'var(--tnet-font-family-mono)',
    size: {
      xs: 'var(--tnet-font-size-xs)',
      sm: 'var(--tnet-font-size-sm)',
      md: 'var(--tnet-font-size-md)',
      lg: 'var(--tnet-font-size-lg)',
      xl: 'var(--tnet-font-size-xl)',
      '2xl': 'var(--tnet-font-size-2xl)',
    },
    weight: {
      regular: 'var(--tnet-font-weight-regular)',
      medium: 'var(--tnet-font-weight-medium)',
      bold: 'var(--tnet-font-weight-bold)',
    },
    lineHeight: {
      tight: 'var(--tnet-line-height-tight)',
      normal: 'var(--tnet-line-height-normal)',
    },
  },
  shadow: {
    sm: 'var(--tnet-shadow-sm)',
    md: 'var(--tnet-shadow-md)',
    lg: 'var(--tnet-shadow-lg)',
  },
  motion: {
    duration: {
      fast: 'var(--tnet-duration-fast)',
      normal: 'var(--tnet-duration-normal)',
    },
    easingStandard: 'var(--tnet-easing-standard)',
  },
  layout: {
    railWidth: 'var(--tnet-rail-width)',
    railWidthExpanded: 'var(--tnet-rail-width-expanded)',
    railIconSize: 'var(--tnet-rail-icon-size)',
    railItemSize: 'var(--tnet-rail-item-size)',
    railGap: 'var(--tnet-rail-gap)',
    titlebarHeight: 'var(--tnet-titlebar-height)',
    zRail: 'var(--tnet-z-rail)',
    zOverlay: 'var(--tnet-z-overlay)',
  },
};

/** Icon rail (narrow sidebar) geometry, derived from layout tokens. */
export interface IconRailMetrics {
  readonly width: string;
  readonly expandedWidth: string;
  readonly iconSize: string;
  readonly itemSize: string;
  readonly gap: string;
}

export const ICON_RAIL: IconRailMetrics = {
  width: TOKENS.layout.railWidth,
  expandedWidth: TOKENS.layout.railWidthExpanded,
  iconSize: TOKENS.layout.railIconSize,
  itemSize: TOKENS.layout.railItemSize,
  gap: TOKENS.layout.railGap,
};

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (THEME_NAMES as readonly string[]).includes(value);
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/**
 * Resolve a stored preference into a concrete theme.
 * `system` follows the OS preference; unknown values are rejected.
 */
export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ThemeResult<ThemeName> {
  if (!isThemePreference(preference)) {
    return fail('E_INVALID_PREFERENCE', `Unknown theme preference: ${String(preference)}`);
  }
  if (preference === 'system') {
    return ok(systemPrefersDark ? 'dark' : 'light');
  }
  return ok(preference);
}

/** Parse a raw stored value into a preference, defaulting to `system`. */
export function parseStoredPreference(raw: string | null | undefined): ThemePreference {
  if (raw === null || raw === undefined || raw === '') {
    return 'system';
  }
  return isThemePreference(raw) ? raw : 'system';
}

/** Minimal storage abstraction so tests can inject a fake. */
export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Read the persisted preference; falls back to `system` on any failure. */
export function loadPreference(storage: ThemeStorage | null | undefined): ThemePreference {
  if (!storage) {
    return 'system';
  }
  try {
    return parseStoredPreference(storage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

/** Persist a preference after validating it. */
export function savePreference(
  storage: ThemeStorage | null | undefined,
  preference: ThemePreference,
): ThemeResult<ThemePreference> {
  if (!isThemePreference(preference)) {
    return fail('E_INVALID_PREFERENCE', `Unknown theme preference: ${String(preference)}`);
  }
  if (!storage) {
    return fail('E_STORAGE_UNAVAILABLE', 'Theme storage is not available');
  }
  try {
    storage.setItem(THEME_STORAGE_KEY, preference);
    return ok(preference);
  } catch {
    return fail('E_STORAGE_UNAVAILABLE', 'Failed to persist theme preference');
  }
}

/** Minimal element surface used to apply a theme (avoids DOM lib dependency). */
export interface ThemeTarget {
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
}

/** Apply a concrete theme to a target element (typically <html>). */
export function applyTheme(target: ThemeTarget, theme: ThemeName): ThemeResult<ThemeName> {
  if (!isThemeName(theme)) {
    return fail('E_INVALID_THEME', `Unknown theme: ${String(theme)}`);
  }
  target.setAttribute(THEME_ATTRIBUTE, theme);
  return ok(theme);
}

/** Read the currently applied theme from a target element. */
export function readAppliedTheme(target: ThemeTarget): ThemeName | null {
  const raw = target.getAttribute(THEME_ATTRIBUTE);
  return isThemeName(raw) ? raw : null;
}

/**
 * Idempotent theme setter: validates, persists and applies.
 * Re-applying the same preference is a no-op success (idempotent).
 */
export function setTheme(
  target: ThemeTarget,
  storage: ThemeStorage | null | undefined,
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ThemeResult<ThemeName> {
  const resolved = resolveTheme(preference, systemPrefersDark);
  if (!resolved.ok) {
    return resolved;
  }
  const applied = applyTheme(target, resolved.value);
  if (!applied.ok) {
    return applied;
  }
  if (storage) {
    savePreference(storage, preference);
  }
  return applied;
}

/** In-memory storage implementation, useful for tests and SSR fallbacks. */
export function createMemoryStorage(initial?: Record<string, string>): ThemeStorage {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem(key: string): string | null {
      return map.has(key) ? (map.get(key) as string) : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
  };
}
