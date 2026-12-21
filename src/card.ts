import { iconSrc } from "./icons";
import { escapeAttr, escapeHtml } from "./utils";

export interface HighlightTextOptions {
  /** 是否区分大小写，默认 false */
  caseSensitive?: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 按普通文本或关键词列表高亮匹配片段，输入文本和关键词都会转义
export function highlightText(
  text: unknown,
  query: string | string[] | undefined,
  options: HighlightTextOptions = {}
): string {
  const source = text == null ? "" : String(text);
  const queries = (Array.isArray(query) ? query : query ? [query] : [])
    .map(function (item) {
      return String(item);
    })
    .filter(function (item) {
      return item.length > 0;
    })
    .sort(function (a, b) {
      return b.length - a.length;
    });
  if (!queries.length) return escapeHtml(source);
  const flags = options.caseSensitive ? "g" : "gi";
  const pattern = new RegExp(queries.map(escapeRegExp).join("|"), flags);
  let out = "";
  let last = 0;
  source.replace(pattern, function (match, offset: number) {
    if (offset > last) out += escapeHtml(source.slice(last, offset));
    out += '<span class="wb-text-highlight">' + escapeHtml(match) + "</span>";
    last = offset + match.length;
    return match;
  });
  if (last < source.length) out += escapeHtml(source.slice(last));
  return out;
}

export interface CardSectionOptions {
  className?: string;
}

// 生成卡片内通用内容块，可用于评分卡等复杂内容组合
export function cardSection(
  content: string,
  options: CardSectionOptions = {}
): string {
  return (
    '<div class="wb-card-section' +
    (options.className ? " " + escapeAttr(options.className) : "") +
    '">' +
    content +
    "</div>"
  );
}

// 卡片内分隔线，可插入任意卡片内容块之间
export function cardDivider(): string {
  return '<div class="wb-card-divider" role="separator"></div>';
}

export interface CardOptions {
  /** 整卡链接地址 */
  href?: string;
  target?: string;
  rel?: string;
  /** 整卡回调动作，输出 data-card-action 属性 */
  action?: string;
  /** 自定义媒体 HTML，优先级高于 image / iconName */
  media?: string;
  /** 图片地址 */
  image?: string;
  imageAlt?: string;
  /** 图标名称，通过 configure().icons 解析 */
  iconName?: string;
  iconFallback?: string;
  title?: string;
  subtitle?: string;
  detail?: string;
  /** 右侧 ID、数量或标签文本 */
  trailing?: string;
  /** 纯文本内容，自动转义并支持高亮 */
  text?: string;
  /** 已转义或需要保留 HTML 的文本内容，优先级高于 text */
  textHtml?: string;
  /** 任意卡片内容 HTML，用于组合文本、混合文本、分隔线、图表等复杂内容 */
  content?: string;
  /** 高亮关键词，可用于 title、subtitle、detail 和 text */
  highlight?: string | string[];
  highlightCaseSensitive?: boolean;
  /** 文本区域最大高度，默认 12rem */
  maxHeight?: string;
  scrollbar?: "auto" | "thin" | "hidden";
  className?: string;
}

function mediaHtml(options: CardOptions): string {
  if (options.media !== undefined) return options.media;
  if (options.image) {
    return (
      '<img src="' +
      escapeAttr(options.image) +
      '" alt="' +
      escapeAttr(options.imageAlt || "") +
      '" draggable="false">'
    );
  }
  if (options.iconName) {
    return (
      '<img src="' +
      escapeAttr(iconSrc(options.iconName, options.iconFallback)) +
      '" alt="" draggable="false">'
    );
  }
  return "";
}

// 生成卡片：带媒体/标题等字段时为行式卡片，只有文本时为文本卡片
export function card(options: CardOptions): string {
  const highlight = options.highlight;
  const highlightOptions: HighlightTextOptions = {
    caseSensitive: options.highlightCaseSensitive
  };
  function field(value?: string): string {
    if (value === undefined) return "";
    return highlightText(value, highlight, highlightOptions);
  }

  const media = mediaHtml(options);
  const hasRow = !!(
    media ||
    options.title !== undefined ||
    options.subtitle !== undefined ||
    options.detail !== undefined ||
    options.trailing !== undefined
  );
  const hasText = options.textHtml !== undefined || options.text !== undefined;
  const hasContent = options.content !== undefined;
  const tag = options.href ? "a" : options.action ? "button" : "div";
  const classes = ["wb-card"];
  if (hasRow && !hasText && !hasContent) classes.push("wb-card-row");
  else if (hasText && !hasRow && !hasContent) classes.push("wb-text-box");
  else if ((hasRow || hasText) && hasContent) classes.push("wb-card-stack");
  if (options.className) classes.push(options.className);

  const attrs = ['class="' + escapeAttr(classes.join(" ")) + '"'];
  if (tag === "a") {
    attrs.push('href="' + escapeAttr(options.href || "") + '"');
    if (options.target) {
      attrs.push('target="' + escapeAttr(options.target) + '"');
    }
    if (options.rel) {
      attrs.push('rel="' + escapeAttr(options.rel) + '"');
    } else if (options.target === "_blank") {
      attrs.push('rel="noopener noreferrer"');
    }
  } else if (tag === "button") {
    attrs.push('type="button"');
    attrs.push('data-card-action="' + escapeAttr(options.action || "") + '"');
  }

  let row = "";
  if (hasRow) {
    const titleRow =
      options.title !== undefined || options.subtitle !== undefined
        ? '<div class="wb-card-title-row">' +
          (options.title !== undefined
            ? '<span class="wb-card-title">' + field(options.title) + "</span>"
            : "") +
          (options.subtitle !== undefined
            ? '<span class="wb-card-subtitle">' +
              field(options.subtitle) +
              "</span>"
            : "") +
          "</div>"
        : "";
    row =
      '<div class="wb-card-row-content">' +
      (media ? '<span class="wb-card-media">' + media + "</span>" : "") +
      '<div class="wb-card-main">' +
      titleRow +
      (options.detail !== undefined
        ? '<div class="wb-card-detail">' + field(options.detail) + "</div>"
        : "") +
      "</div>" +
      (options.trailing !== undefined
        ? '<span class="wb-card-trailing">' +
          escapeHtml(options.trailing) +
          "</span>"
        : "") +
      "</div>";
  }

  let text = "";
  if (hasText) {
    const textClasses = ["wb-text-box-content", "scroll-area", "select-text"];
    if (options.scrollbar === "hidden") {
      textClasses.push("scroll-area-hidden");
    } else if (options.scrollbar !== "auto") {
      textClasses.push("scroll-area-thin");
    }
    const style = options.maxHeight
      ? ' style="--wb-text-box-max-height:' +
        escapeAttr(options.maxHeight) +
        '"'
      : "";
    const content =
      options.textHtml !== undefined
        ? options.textHtml
        : field(options.text || "");
    text =
      '<div class="' +
      escapeAttr(textClasses.join(" ")) +
      '"' +
      style +
      ">" +
      content +
      "</div>";
  }

  let content = "";
  if (hasContent) {
    content =
      '<div class="wb-card-content">' + (options.content || "") + "</div>";
  }

  return (
    "<" +
    tag +
    " " +
    attrs.join(" ") +
    ">" +
    row +
    text +
    content +
    "</" +
    tag +
    ">"
  );
}

export interface TextBoxOptions {
  /** 附加到外层的 class */
  className?: string;
  /** 文本区域最大高度，默认 12rem */
  maxHeight?: string;
  /** 滚动条样式，默认 thin */
  scrollbar?: "auto" | "thin" | "hidden";
}

// 生成文本卡片，内容按 HTML 插入；等价于只有 textHtml 的 card
export function textBox(content: string, options: TextBoxOptions = {}): string {
  return card({
    textHtml: content,
    maxHeight: options.maxHeight,
    scrollbar: options.scrollbar,
    className: options.className
  });
}
