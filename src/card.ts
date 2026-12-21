import { iconSrc } from "./icons";
import { escapeAttr, escapeHtml } from "./utils";

export interface HighlightTextOptions {
  /** 是否区分大小写，默认 false */
  caseSensitive?: boolean;
  /** 最大保留字符数，传入时超出会截断并加省略号 */
  maxLength?: number;
  /** 截断时优先将高亮匹配放在中间，默认 true */
  keepMatch?: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeQueries(query: string | string[] | undefined): string[] {
  return (Array.isArray(query) ? query : query ? [query] : [])
    .map(function (item) {
      return String(item);
    })
    .filter(function (item) {
      return item.length > 0;
    })
    .sort(function (a, b) {
      return b.length - a.length;
    });
}

function buildPattern(
  queries: string[],
  caseSensitive: boolean
): RegExp | null {
  if (!queries.length) return null;
  return new RegExp(
    queries.map(escapeRegExp).join("|"),
    caseSensitive ? "g" : "gi"
  );
}

function wrapHighlight(
  source: string,
  queries: string[],
  options: HighlightTextOptions
): string {
  const pattern = buildPattern(queries, !!options.caseSensitive);
  if (!pattern) return escapeHtml(source);
  let out = "";
  let last = 0;
  source.replace(pattern, function (match: string, offset: number) {
    if (offset > last) out += escapeHtml(source.slice(last, offset));
    out += '<span class="wb-text-highlight">' + escapeHtml(match) + "</span>";
    last = offset + match.length;
    return match;
  });
  if (last < source.length) out += escapeHtml(source.slice(last));
  return out;
}

// 按普通文本或关键词列表高亮匹配片段，输入文本和关键词都会转义
export function highlightText(
  text: unknown,
  query: string | string[] | undefined,
  options: HighlightTextOptions = {}
): string {
  let source = text == null ? "" : String(text);
  const queries = normalizeQueries(query);
  const maxLength = options.maxLength;
  if (!queries.length && maxLength === undefined) {
    return escapeHtml(source);
  }
  let prefix = "";
  let suffix = "";
  if (maxLength !== undefined && maxLength > 0 && source.length > maxLength) {
    const limit = Math.max(1, Math.floor(maxLength));
    let start = 0;
    let end = limit;
    if (queries.length && options.keepMatch !== false) {
      const pattern = buildPattern(queries, !!options.caseSensitive);
      const match = pattern ? pattern.exec(source) : null;
      if (match && match.index >= 0) {
        const matchStart = match.index;
        const matchEnd = matchStart + match[0].length;
        const matchLength = matchEnd - matchStart;
        const budget = Math.max(limit, matchLength);
        const leftBudget = Math.floor((budget - matchLength) / 2);
        start = Math.max(0, matchStart - leftBudget);
        end = Math.min(
          source.length,
          matchEnd + (budget - matchLength - leftBudget)
        );
        if (start === 0) end = Math.min(source.length, budget);
        else if (end === source.length)
          start = Math.max(0, source.length - budget);
      }
    }
    if (start > 0) prefix = "…";
    if (end < source.length) suffix = "…";
    source = source.slice(start, end);
  }
  return (
    escapeHtml(prefix) +
    wrapHighlight(source, queries, options) +
    escapeHtml(suffix)
  );
}

export interface CardSectionOptions {
  className?: string;
  /** 是否作为卡片区块标题显示 */
  title?: boolean;
}

// 生成卡片内通用内容块，可用于评分卡等复杂内容组合
export function cardSection(
  content: string,
  options: CardSectionOptions = {}
): string {
  const classes = ["wb-card-section"];
  if (options.title) classes.push("wb-card-section-title");
  if (options.className) classes.push(options.className);
  return (
    '<div class="' + escapeAttr(classes.join(" ")) + '">' + content + "</div>"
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
  /** 文本行数限制，按字段配置 */
  lines?: {
    title?: number;
    subtitle?: number;
    detail?: number;
    text?: number;
  };
  /** 高亮截断时每行估算字符数，默认 24 */
  lineChars?: number;
  highlightCaseSensitive?: boolean;
  /** 文本区域最大高度，默认 12rem */
  maxHeight?: string;
  scrollbar?: "auto" | "thin" | "hidden";
  /** 是否启用静态外框，默认 false */
  bordered?: boolean;
  /** 是否启用浮层阴影，默认 false */
  elevated?: boolean;
  /** 是否使用浮层表面预设：浮层外框 + 阴影，默认 false */
  overlay?: boolean;
  /** 自定义卡片圆角，写入 --wb-card-radius */
  radius?: string;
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
  function lineLimit(
    fieldName: "title" | "subtitle" | "detail" | "text"
  ): number {
    const specified = options.lines && options.lines[fieldName];
    if (specified !== undefined) return Math.max(0, Math.floor(specified));
    return fieldName === "title" || fieldName === "subtitle" ? 1 : 0;
  }

  function field(
    value: string | undefined,
    fieldName: "title" | "subtitle" | "detail" | "text"
  ): string {
    if (value === undefined) return "";
    const lines = lineLimit(fieldName);
    const maxLength =
      highlight && lines > 0
        ? lines * Math.max(1, Math.floor(options.lineChars || 24))
        : undefined;
    return highlightText(value, highlight, {
      ...highlightOptions,
      maxLength: maxLength,
      keepMatch: true
    });
  }

  function clampClass(
    fieldName: "title" | "subtitle" | "detail" | "text"
  ): string {
    const lines = lineLimit(fieldName);
    if (fieldName === "title" || fieldName === "subtitle") {
      return lines > 1 ? " wb-card-clamp" : "";
    }
    return lines > 0 ? " wb-card-clamp" : "";
  }

  function clampStyle(
    fieldName: "title" | "subtitle" | "detail" | "text"
  ): string {
    const lines = lineLimit(fieldName);
    const shouldClamp =
      fieldName === "title" || fieldName === "subtitle" ? lines > 1 : lines > 0;
    return shouldClamp ? "--wb-card-lines:" + lines : "";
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
  if (options.bordered) classes.push("wb-card-bordered");
  if (options.elevated) classes.push("wb-card-elevated");
  if (options.overlay) classes.push("wb-card-overlay");
  if (options.className) classes.push(options.className);

  const surfaceStyles: string[] = [];
  const radius = options.radius && options.radius.trim();
  if (radius) surfaceStyles.push("--wb-card-radius:" + radius);
  const attrs = ['class="' + escapeAttr(classes.join(" ")) + '"'];
  if (surfaceStyles.length) {
    attrs.push('style="' + escapeAttr(surfaceStyles.join(";")) + '"');
  }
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
            ? '<span class="wb-card-title' +
              clampClass("title") +
              '"' +
              (clampStyle("title")
                ? ' style="' + clampStyle("title") + '"'
                : "") +
              ">" +
              field(options.title, "title") +
              "</span>"
            : "") +
          (options.subtitle !== undefined
            ? '<span class="wb-card-subtitle' +
              clampClass("subtitle") +
              '"' +
              (clampStyle("subtitle")
                ? ' style="' + clampStyle("subtitle") + '"'
                : "") +
              ">" +
              field(options.subtitle, "subtitle") +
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
        ? '<div class="wb-card-detail' +
          clampClass("detail") +
          '"' +
          (clampStyle("detail")
            ? ' style="' + clampStyle("detail") + '"'
            : "") +
          ">" +
          field(options.detail, "detail") +
          "</div>"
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
    if (clampClass("text")) textClasses.push("wb-card-clamp");
    const styleParts: string[] = [];
    if (options.maxHeight) {
      styleParts.push(
        "--wb-text-box-max-height:" + escapeAttr(options.maxHeight)
      );
    }
    if (clampStyle("text")) styleParts.push(clampStyle("text"));
    const style = styleParts.length
      ? ' style="' + styleParts.join(";") + '"'
      : "";
    const content =
      options.textHtml !== undefined
        ? options.textHtml
        : field(options.text || "", "text");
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
