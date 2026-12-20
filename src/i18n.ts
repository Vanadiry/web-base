import { getConfig } from "./config";

export type I18nMessages = Record<string, string>;

let currentLocale = "zh-CN";
let messages: I18nMessages = {};
let readyPromise: Promise<I18nMessages> | null = null;

export function flattenI18n(
  raw: unknown,
  prefix = "",
  out: I18nMessages = {}
): I18nMessages {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  Object.keys(raw).forEach(function (key) {
    if (key.charAt(0) === "_") return;
    const value = (raw as Record<string, unknown>)[key];
    const full = prefix ? prefix + "." + key : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      flattenI18n(value, full, out);
    } else if (typeof value === "string") {
      out[full] = value;
    }
  });
  return out;
}

export function setI18nMessages(raw: unknown, locale?: string): I18nMessages {
  messages = flattenI18n(raw);
  if (locale) currentLocale = locale;
  return messages;
}

export function t(
  key: string,
  params?: Record<string, string | number>
): string {
  const text = messages[key];
  if (text === undefined) {
    const fallback = getConfig().t;
    return fallback ? fallback(key, params) : key;
  }
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, function (match, name) {
    return Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match;
  });
}

export function fetchLocaleFile(
  code: string,
  base = getConfig().localeBase
): Promise<unknown> {
  const url =
    base.replace(/\/$/, "") + "/" + encodeURIComponent(code) + ".json";
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error("locale " + code + ": " + res.status);
    return res.json();
  });
}

export function loadLocale(
  locale: string,
  base?: string
): Promise<I18nMessages> {
  const requested = locale || "zh-CN";
  let loaded = requested;
  return fetchLocaleFile(requested, base)
    .catch(function () {
      loaded = "zh-CN";
      return fetchLocaleFile(loaded, base);
    })
    .then(function (data) {
      currentLocale = loaded;
      messages = flattenI18n(data);
      document.documentElement.lang = loaded;
      return messages;
    })
    .catch(function () {
      currentLocale = loaded;
      messages = {};
      return messages;
    });
}

export function initI18n(locale?: string): Promise<I18nMessages> {
  const target = locale || getConfig().locale || "zh-CN";
  readyPromise = loadLocale(target);
  return readyPromise;
}

export function getI18nReady(): Promise<I18nMessages> {
  return readyPromise || Promise.resolve(messages);
}

export function getLocale(): string {
  return currentLocale;
}
