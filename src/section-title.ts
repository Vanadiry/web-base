import { escapeAttr, escapeHtml } from "./utils";

export type SectionTitleTag = "h2" | "h3" | "h4" | "div" | "span";

export interface SectionTitleOptions {
  /** 标题后的附加 HTML，例如数量或操作按钮 */
  extra?: string;
  /** 标题标签，默认 h3 */
  as?: SectionTitleTag;
  /** 外层附加 class，例如 mb-3 */
  className?: string;
  /** 标题文字附加 class */
  labelClassName?: string;
  /** 标题文字 id */
  id?: string;
}

const TITLE_TAGS: SectionTitleTag[] = ["h2", "h3", "h4", "div", "span"];

// 带主题色竖条的小标题，可自由拼接 extra 内容
export function sectionTitle(
  text: string,
  options: SectionTitleOptions = {}
): string {
  const tag =
    options.as && TITLE_TAGS.indexOf(options.as) >= 0 ? options.as : "h3";
  const extra = options.extra || "";
  return (
    '<div class="wb-section-title' +
    (options.className ? " " + escapeAttr(options.className) : "") +
    '">' +
    '<span class="wb-section-bar" aria-hidden="true"></span>' +
    "<" +
    tag +
    ' class="wb-section-title-label' +
    (options.labelClassName ? " " + escapeAttr(options.labelClassName) : "") +
    '"' +
    (options.id ? ' id="' + escapeAttr(options.id) + '"' : "") +
    ">" +
    escapeHtml(text) +
    "</" +
    tag +
    ">" +
    extra +
    "</div>"
  );
}
