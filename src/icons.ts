import { getConfig } from "./config";

function isAbsoluteUrl(value: string): boolean {
  return (
    /^(?:[a-z]+:)?\/\//i.test(value) ||
    value.startsWith("/") ||
    value.startsWith("data:")
  );
}

// 解析图标地址：优先使用配置里的 icons[name]，否则使用相对 assetsBase 的回退路径
export function iconSrc(name: string, fallback = ""): string {
  const cfg = getConfig();
  const value = cfg.icons[name] || fallback;
  if (!value) return "";
  if (isAbsoluteUrl(value)) return value;
  const base = cfg.assetsBase.replace(/\/$/, "");
  return base + "/" + value.replace(/^\//, "");
}
