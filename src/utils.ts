import { getConfig } from "./config";

// HTML 文本转义：把动态文本安全地拼进 innerHTML
export function escapeHtml(value: unknown): string {
  if (value == null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 属性值转义：保留 <> 供 data-tip 等属性承载 HTML 片段
export function escapeAttr(value: unknown): string {
  if (value == null) return "";
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

// 是否减少动态效果
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// 按减少动效偏好返回实际动画时长
export function motionDuration(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}

const MOTION_EASE_FALLBACK = {
  standard: "cubic-bezier(0.4, 0, 0.2, 1)",
  enter: "cubic-bezier(0.16, 1, 0.3, 1)",
  exit: "cubic-bezier(0.4, 0, 1, 1)",
  smooth: "cubic-bezier(0.22, 1, 0.36, 1)"
};

export type MotionEasingName = keyof typeof MOTION_EASE_FALLBACK;

// 读取当前主题的标准化缓动曲线，供 Web Animations API 等 JS 动画使用
export function motionEasing(name: MotionEasingName = "standard"): string {
  if (
    typeof document === "undefined" ||
    typeof getComputedStyle !== "function"
  ) {
    return MOTION_EASE_FALLBACK[name];
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue("--wb-ease-" + name)
    .trim();
  return value || MOTION_EASE_FALLBACK[name];
}

// 复制文本；失败时返回 rejected promise，由调用方提示
export function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise(function (resolve, reject) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    ta.remove();
    if (ok) resolve();
    else reject(new Error(getConfig().t("common.copyFailed")));
  });
}

// 补全相对路径为绝对 URL；协议相对地址原样返回
export function absoluteUrl(url: string): string {
  if (typeof url === "string" && url.trim().indexOf("//") === 0) {
    return url.trim();
  }
  try {
    return new URL(url, location.origin).href;
  } catch (_) {
    return url;
  }
}

// 唯一允许打开的协议，阻止 javascript: 等危险协议
export function isAllowedUrl(url: string): boolean {
  try {
    var protocol = new URL(url, location.origin).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch (_) {
    return false;
  }
}
