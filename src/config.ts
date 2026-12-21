export type ThemeMode = "auto" | "dark" | "light";

export interface ThemeConfig {
  storageKey: string;
  colorStorageKey: string;
  defaultMode: ThemeMode;
  defaultColor: string;
  colors: string[];
}

export interface ToastConfig {
  /** 同时保留的最大 Toast 数量；0 或负数表示不限制 */
  maxVisible: number;
  defaultDuration: number;
}

export interface StyleConfig {
  /** 全局默认禁用文本选中，通过 .select-text 开白名单 */
  disableSelection: boolean;
  /** 全局光标规则（正文默认箭头、输入框文本、.select-text 指针） */
  customCursor: boolean;
  /** 全局细滚动条样式；.thin-scroll 始终可用 */
  customScrollbar: boolean;
  /** 禁止图片拖拽，并默认禁止图片选中 */
  disableImageDrag: boolean;
}

export interface ButtonConfig {
  /** 按钮临时文案变化时是否允许自动改变宽度；默认 false */
  autoWidth: boolean;
}

export interface TooltipConfig {
  /** 是否允许 Tooltip 固定为可交互浮层；默认 false */
  pinnable: boolean;
}

export interface ZIndexConfig {
  toast: number;
  progress: number;
  modal: number;
  lightbox: number;
  tooltip: number;
}

export interface WebBaseConfig {
  locale: string;
  localeBase: string;
  assetsBase: string;
  icons: Record<string, string>;
  theme: ThemeConfig;
  toast: ToastConfig;
  style: StyleConfig;
  button: ButtonConfig;
  tooltip: TooltipConfig;
  /** 浮层是否使用动态层级；关闭后直接使用基础 z-index */
  dynamicZIndex: boolean;
  zIndex: ZIndexConfig;
  openUrl: (url: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends (...args: never[]) => unknown
      ? T[K]
      : DeepPartial<T[K]>
    : T[K];
};

export const defaultConfig: WebBaseConfig = {
  locale: "zh-CN",
  localeBase: "/locales",
  assetsBase: "/assets",
  icons: {},
  theme: {
    storageKey: "theme",
    colorStorageKey: "theme_color",
    defaultMode: "auto",
    defaultColor: "default",
    colors: ["default", "pink", "miku"]
  },
  toast: {
    maxVisible: 100,
    defaultDuration: 5000
  },
  style: {
    disableSelection: true,
    customCursor: true,
    customScrollbar: true,
    disableImageDrag: true
  },
  button: {
    autoWidth: false
  },
  tooltip: {
    pinnable: false
  },
  dynamicZIndex: true,
  zIndex: {
    toast: 300,
    progress: 250,
    modal: 400,
    lightbox: 400,
    tooltip: 200
  },
  openUrl: function (url: string) {
    window.open(url, "_blank", "noopener");
  },
  t: function (key) {
    return key;
  }
};

function merge<T>(base: T, overrides?: DeepPartial<T>): T {
  if (!overrides) return base;
  var result = { ...base } as T;
  for (const key of Object.keys(overrides) as Array<keyof T>) {
    const value = overrides[key];
    if (value === undefined) continue;
    const current = base[key];
    if (
      current &&
      typeof current === "object" &&
      !Array.isArray(current) &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      result[key] = merge(
        current,
        value as DeepPartial<T[keyof T]>
      ) as T[keyof T];
    } else {
      result[key] = value as T[keyof T];
    }
  }
  return result;
}

let currentConfig: WebBaseConfig = merge(defaultConfig);

function setStyleFlag(root: HTMLElement, name: string, on: boolean): void {
  if (on) root.setAttribute(name, "");
  else root.removeAttribute(name);
}

export function applyStyleConfig(
  style: StyleConfig = currentConfig.style
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  setStyleFlag(root, "data-wb-allow-selection", !style.disableSelection);
  setStyleFlag(root, "data-wb-native-cursor", !style.customCursor);
  setStyleFlag(root, "data-wb-native-scrollbar", !style.customScrollbar);
  setStyleFlag(root, "data-wb-allow-image-drag", !style.disableImageDrag);
}

export function configure(
  overrides: DeepPartial<WebBaseConfig>
): WebBaseConfig {
  currentConfig = merge(defaultConfig, overrides);
  applyStyleConfig();
  return currentConfig;
}

export function getConfig(): WebBaseConfig {
  return currentConfig;
}
