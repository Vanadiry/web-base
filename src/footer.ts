import { escapeAttr, escapeHtml } from "./utils";

export interface FooterLink {
  label: string;
  /** 回调动作，输出 data-footer-action 供调用方绑定 */
  action?: string;
  /** 普通链接地址 */
  href?: string;
  target?: string;
  rel?: string;
}

export type FooterMetaItem = string | FooterLink;

export interface FooterOptions {
  title?: string;
  /** 普通说明文本，支持单行或多行 */
  text?: string | string[];
  /** 元信息行，项目之间自动插入分隔线 */
  meta?: FooterMetaItem[];
  className?: string;
}

function metaHtml(item: FooterMetaItem): string {
  if (typeof item === "string") {
    return '<span class="wb-footer-text">' + escapeHtml(item) + "</span>";
  }
  const label = escapeHtml(item.label);
  if (item.href) {
    const target = item.target
      ? ' target="' + escapeAttr(item.target) + '"'
      : "";
    const rel = item.rel
      ? ' rel="' + escapeAttr(item.rel) + '"'
      : item.target === "_blank"
        ? ' rel="noopener noreferrer"'
        : "";
    return (
      '<a class="wb-footer-link" href="' +
      escapeAttr(item.href) +
      '"' +
      target +
      rel +
      ">" +
      label +
      "</a>"
    );
  }
  if (item.action) {
    return (
      '<button type="button" class="wb-footer-link" data-footer-action="' +
      escapeAttr(item.action) +
      '">' +
      label +
      "</button>"
    );
  }
  return '<span class="wb-footer-text">' + label + "</span>";
}

// 生成设置页等场景使用的静态页脚，内容与操作均由调用方传入
export function footer(options: FooterOptions = {}): string {
  const parts: string[] = [];
  if (options.title) {
    parts.push(
      '<div class="wb-footer-title">' + escapeHtml(options.title) + "</div>"
    );
  }
  const texts = Array.isArray(options.text)
    ? options.text
    : options.text !== undefined
      ? [options.text]
      : [];
  texts.forEach(function (text) {
    parts.push('<div class="wb-footer-text">' + escapeHtml(text) + "</div>");
  });
  const meta = (options.meta || []).filter(function (item) {
    return typeof item === "string" ? item.length > 0 : !!item.label;
  });
  if (meta.length) {
    const items = meta
      .map(metaHtml)
      .join('<span class="wb-footer-separator" aria-hidden="true"></span>');
    parts.push('<div class="wb-footer-row">' + items + "</div>");
  }
  const classes = ["wb-footer"];
  if (options.className) classes.push(options.className);
  return (
    '<footer class="' +
    escapeAttr(classes.join(" ")) +
    '">' +
    parts.join("") +
    "</footer>"
  );
}
