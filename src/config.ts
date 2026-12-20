export type ThemeMode = "auto" | "dark" | "light";

export interface ThemeConfig {
  storageKey: string;
  colorStorageKey: string;
  defaultMode: ThemeMode;
  defaultColor: string;
  colors: string[];
}

export interface ToastConfig {
  maxVisible: number;
  defaultDuration: number;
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
    maxVisible: 5,
    defaultDuration: 5000
  },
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

export function configure(
  overrides: DeepPartial<WebBaseConfig>
): WebBaseConfig {
  currentConfig = merge(defaultConfig, overrides);
  return currentConfig;
}

export function getConfig(): WebBaseConfig {
  return currentConfig;
}
