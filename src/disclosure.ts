import { t } from "./i18n";
import { escapeAttr, escapeHtml } from "./utils";

export interface DisclosureItemOptions {
  /** 折叠项基础 id，用于关联按钮与内容区域 */
  id?: string;
  title: string;
  subtitle?: string;
  subline?: string;
  /** 右侧小标题，例如许可证名称 */
  tag?: string;
  /** 标题作为普通链接 */
  titleHref?: string;
  /** 链接打开方式，配合 titleHref 使用 */
  titleTarget?: string;
  /** 标题作为回调按钮，输出 data-disclosure-action 供调用方绑定 */
  titleAction?: string;
  /** 折叠内容 HTML，为空时渲染为不可折叠的静态行 */
  content?: string;
  /** 初始是否展开 */
  open?: boolean;
}

let disclosureSeq = 0;

function titleHtml(options: DisclosureItemOptions): string {
  const title = escapeHtml(options.title);
  if (options.titleAction) {
    return (
      '<button type="button" class="wb-disclosure-title wb-disclosure-link wb-disclosure-title-button" data-disclosure-action="' +
      escapeAttr(options.titleAction) +
      '">' +
      title +
      "</button>"
    );
  }
  if (options.titleHref) {
    const target = options.titleTarget
      ? ' target="' + escapeAttr(options.titleTarget) + '"'
      : "";
    const rel =
      options.titleTarget === "_blank" ? ' rel="noopener noreferrer"' : "";
    return (
      '<a class="wb-disclosure-title wb-disclosure-link" href="' +
      escapeAttr(options.titleHref) +
      '"' +
      target +
      rel +
      ">" +
      title +
      "</a>"
    );
  }
  return '<span class="wb-disclosure-title">' + title + "</span>";
}

// 生成可折叠行；内容为空时生成静态行
export function disclosureItem(options: DisclosureItemOptions): string {
  const id = options.id || "wb-disclosure-" + ++disclosureSeq;
  const bodyId = id + "-body";
  const hasBody = !!options.content;
  const open = hasBody && !!options.open;
  const title = titleHtml(options);
  const subtitle = options.subtitle
    ? '<span class="wb-disclosure-subtitle">' +
      escapeHtml(options.subtitle) +
      "</span>"
    : "";
  const subline = options.subline
    ? '<div class="wb-disclosure-subline">' +
      escapeHtml(options.subline) +
      "</div>"
    : "";
  const tag = options.tag
    ? '<span class="wb-disclosure-tag">' + escapeHtml(options.tag) + "</span>"
    : "";
  const toggle = hasBody
    ? '<button type="button" class="wb-disclosure-toggle" data-wb-disclosure-toggle aria-expanded="' +
      String(open) +
      '" aria-controls="' +
      escapeAttr(bodyId) +
      '" aria-label="' +
      escapeAttr(t(open ? "common.collapse" : "common.expand")) +
      '"><span class="wb-disclosure-chevron" aria-hidden="true"></span></button>'
    : "";
  const head =
    '<div class="wb-disclosure-head" data-wb-disclosure-head>' +
    '<div class="wb-disclosure-main">' +
    '<div class="wb-disclosure-title-row">' +
    title +
    subtitle +
    "</div>" +
    subline +
    "</div>" +
    tag +
    toggle +
    "</div>";
  if (!hasBody) {
    return (
      '<div class="wb-disclosure-item wb-disclosure-static"' +
      (options.id ? ' id="' + escapeAttr(options.id) + '"' : "") +
      ">" +
      head +
      "</div>"
    );
  }
  return (
    '<div class="wb-disclosure-item' +
    (open ? " is-open" : "") +
    '" id="' +
    escapeAttr(id) +
    '">' +
    head +
    '<div class="wb-disclosure-body" id="' +
    escapeAttr(bodyId) +
    '"' +
    (open ? "" : ' inert aria-hidden="true"') +
    '><div class="wb-disclosure-body-inner"><div class="wb-disclosure-body-content">' +
    options.content +
    "</div></div></div>" +
    "</div>"
  );
}

export function setDisclosureOpen(item: HTMLElement, open: boolean): void {
  const toggle = item.querySelector<HTMLElement>("[data-wb-disclosure-toggle]");
  const body = item.querySelector<HTMLElement>(".wb-disclosure-body");
  if (!toggle || !body) return;
  item.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute(
    "aria-label",
    t(open ? "common.collapse" : "common.expand")
  );
  if (open) {
    body.removeAttribute("inert");
    body.removeAttribute("aria-hidden");
  } else {
    body.setAttribute("inert", "");
    body.setAttribute("aria-hidden", "true");
  }
}

export function toggleDisclosureItem(item: HTMLElement): void {
  setDisclosureOpen(item, !item.classList.contains("is-open"));
}

// 绑定容器内折叠行的展开、收起和整行点击交互
export function bindDisclosures(root: ParentNode = document): () => void {
  const target = root as unknown as EventTarget;
  const onClick = function (event: Event): void {
    const eventTarget = event.target instanceof Element ? event.target : null;
    if (!eventTarget) return;
    const head = eventTarget.closest<HTMLElement>("[data-wb-disclosure-head]");
    if (!head) return;
    const item = head.closest<HTMLElement>(".wb-disclosure-item");
    if (!item || item.classList.contains("wb-disclosure-static")) return;
    const toggle = head.querySelector<HTMLElement>(
      "[data-wb-disclosure-toggle]"
    );
    const interactive = eventTarget.closest(
      "a, button, input, select, textarea, [role='button']"
    );
    if (interactive && interactive !== toggle) return;
    toggleDisclosureItem(item);
  };
  target.addEventListener("click", onClick);
  return function () {
    target.removeEventListener("click", onClick);
  };
}
