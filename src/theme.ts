import { getConfig, type ThemeMode } from "./config";

let currentMode: ThemeMode = "auto";
let currentColor = "default";
let media: MediaQueryList | null = null;
let listening = false;

function normalizeMode(value: unknown): ThemeMode {
  return value === "light" || value === "dark" ? value : "auto";
}

function normalizeColor(value: unknown): string {
  const cfg = getConfig().theme;
  const color = typeof value === "string" ? value : "";
  return color && cfg.colors.indexOf(color) >= 0 ? color : cfg.defaultColor;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (_) {}
}

function isLight(theme: ThemeMode): boolean {
  if (theme === "light") return true;
  if (theme === "dark") return false;
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

function applyMode(theme: ThemeMode): void {
  document.documentElement.classList.toggle("light", isLight(theme));
}

function applyColor(color: string): void {
  currentColor = normalizeColor(color);
  document.documentElement.dataset.themeColor = currentColor;
}

function onSystemThemeChange(): void {
  if (currentMode === "auto") applyMode("auto");
}

// 初始化主题和主题色，应在应用启动时调用
export function initTheme(): void {
  const cfg = getConfig().theme;
  currentMode = normalizeMode(readStorage(cfg.storageKey) || cfg.defaultMode);
  currentColor = normalizeColor(
    readStorage(cfg.colorStorageKey) || cfg.defaultColor
  );
  applyMode(currentMode);
  applyColor(currentColor);
  if (!listening) {
    media = window.matchMedia("(prefers-color-scheme: light)");
    media.addEventListener("change", onSystemThemeChange);
    listening = true;
  }
}

export function setThemePreference(
  theme: ThemeMode | string,
  persist = true
): void {
  const next = normalizeMode(theme);
  currentMode = next;
  if (persist) writeStorage(getConfig().theme.storageKey, next);
  applyMode(next);
}

export function getThemePreference(): ThemeMode {
  return currentMode;
}

export function setThemeColorPreference(color: string, persist = true): void {
  currentColor = normalizeColor(color);
  if (persist) writeStorage(getConfig().theme.colorStorageKey, currentColor);
  applyColor(currentColor);
}

export function getThemeColorPreference(): string {
  return currentColor;
}

export function disposeTheme(): void {
  if (media) {
    media.removeEventListener("change", onSystemThemeChange);
    media = null;
  }
  listening = false;
}
