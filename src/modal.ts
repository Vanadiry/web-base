import { getConfig } from "./config";
import { t } from "./i18n";
import { iconSrc } from "./icons";
import { markLayer } from "./layers";
import {
  escapeAttr,
  escapeHtml,
  motionDuration,
  prefersReducedMotion
} from "./utils";

export type ModalSize = "sm" | "md" | "lg";

export interface ModalOptions {
  fill?: boolean;
  size?: ModalSize;
}

export interface ModalHeaderOptions {
  title?: string;
  subtitle?: string;
  close?: boolean;
  closeLabel?: string;
  titleId?: string;
  /** 是否显示标题栏底部分隔线，默认 false */
  divider?: boolean;
}

export interface ModalFooterOptions {
  /** 是否显示底部操作区顶部分隔线，默认 false */
  divider?: boolean;
}

export interface ModalContentOptions {
  title?: string;
  subtitle?: string;
  body?: string;
  footer?: string;
  size?: ModalSize;
  fill?: boolean;
  close?: boolean;
  ariaLabel?: string;
  /** 标题栏底部分隔线，默认 false */
  headerDivider?: boolean;
  /** 底部操作区顶部分隔线，默认 false */
  footerDivider?: boolean;
}

export interface ConfirmOptions {
  title?: string;
  okText?: string;
  danger?: boolean;
}

interface ModalElement extends HTMLDivElement {
  _closing?: boolean;
  _prevFocus?: Element | null;
}

let modalScrollLocks = 0;
let modalPrevPageOverflow = "";
let modalSeq = 0;

function pageScroll(): HTMLElement | null {
  return document.getElementById("page-scroll");
}

export function lockScroll(): void {
  if (modalScrollLocks++ === 0) {
    const page = pageScroll();
    if (!page) return;
    modalPrevPageOverflow = page.style.overflowY;
    page.style.overflowY = "hidden";
  }
}

export function unlockScroll(): void {
  if (modalScrollLocks > 0 && --modalScrollLocks === 0) {
    const page = pageScroll();
    if (page) page.style.overflowY = modalPrevPageOverflow;
  }
}

export function modalFocusables(root: ParentNode): HTMLElement[] {
  return Array.prototype.filter.call(
    root.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ),
    function (node: HTMLElement) {
      return (
        !(node as HTMLButtonElement).disabled &&
        node.getClientRects().length > 0
      );
    }
  );
}

// 关闭按钮：配合 showModal 的 data-modal-close 自动关闭
export function modalCloseButton(label?: string): string {
  const closeLabel = label || t("common.close");
  return (
    '<button type="button" class="modal-close" data-modal-close aria-label="' +
    escapeAttr(closeLabel) +
    '"><img src="' +
    escapeAttr(iconSrc("close", "svg/close.svg")) +
    '" alt="" draggable="false"></button>'
  );
}

// 标准弹窗标题栏：plain text 标题/副标题 + 右上角关闭按钮
export function modalHeader(options: ModalHeaderOptions = {}): string {
  const title = options.title
    ? '<div class="wb-modal-title"' +
      (options.titleId ? ' id="' + escapeAttr(options.titleId) + '"' : "") +
      ">" +
      escapeHtml(options.title) +
      "</div>"
    : "";
  const subtitle = options.subtitle
    ? '<div class="wb-modal-subtitle">' +
      escapeHtml(options.subtitle) +
      "</div>"
    : "";
  const heading =
    title || subtitle
      ? '<div class="min-w-0">' + title + subtitle + "</div>"
      : "";
  const close =
    options.close === false ? "" : modalCloseButton(options.closeLabel);
  if (!heading && !close) return "";
  return (
    '<div class="wb-modal-header' +
    (!heading ? " wb-modal-header-bare" : "") +
    (options.divider ? " wb-modal-header-divided" : "") +
    '">' +
    heading +
    close +
    "</div>"
  );
}

// 弹窗分隔线元素，可插入在任意内容块之间
export function modalDivider(): string {
  return '<div class="wb-modal-divider" role="separator"></div>';
}

// 标准弹窗内容区；默认使用细滚动条
export function modalBody(
  content: string,
  options: { scroll?: boolean } = {}
): string {
  return (
    '<div class="wb-modal-body' +
    (options.scroll === false ? " wb-modal-body-static" : " scroll-area-thin") +
    '">' +
    content +
    "</div>"
  );
}

export function modalFooter(
  actions: string,
  options: ModalFooterOptions = {}
): string {
  return (
    '<div class="wb-modal-footer' +
    (options.divider ? " wb-modal-footer-divided" : "") +
    '">' +
    actions +
    "</div>"
  );
}

// 由内容块组合出一个标准弹窗
export function createModal(options: ModalContentOptions): HTMLDivElement {
  const titleId = options.title ? "wb-modal-title-" + ++modalSeq : "";
  const header =
    options.title || options.subtitle
      ? modalHeader({
          title: options.title,
          subtitle: options.subtitle,
          close: options.close,
          titleId,
          divider: options.headerDivider
        })
      : options.close !== false
        ? modalHeader({ close: true })
        : "";
  const body = options.body !== undefined ? modalBody(options.body) : "";
  const footer = options.footer
    ? modalFooter(options.footer, { divider: options.footerDivider })
    : "";
  const modal = showModal(
    '<div class="wb-modal-layout">' + header + body + footer + "</div>",
    {
      size: options.size,
      fill: options.fill
    }
  );
  const card = modal.querySelector<HTMLElement>(".wb-modal");
  if (card) {
    if (titleId) card.setAttribute("aria-labelledby", titleId);
    else if (options.ariaLabel)
      card.setAttribute("aria-label", options.ariaLabel);
  }
  return modal;
}

export function confirmDialog(
  msg: string,
  cb: () => void,
  opts: ConfirmOptions = {}
): HTMLDivElement {
  const okText = opts.okText || t("common.confirm");
  const okClass = opts.danger
    ? "wb-btn wb-btn-danger flex-1"
    : "wb-btn wb-btn-primary flex-1";
  const el = createModal({
    title: opts.title,
    body:
      '<p id="confirm-msg" class="wb-modal-message">' +
      escapeHtml(msg) +
      "</p>",
    footer:
      '<button id="btn-confirm-cancel" type="button" data-autofocus class="wb-btn flex-1">' +
      escapeHtml(t("common.cancel")) +
      "</button>" +
      '<button id="btn-confirm-exec" type="button" class="' +
      okClass +
      '">' +
      escapeHtml(okText) +
      "</button>",
    size: "sm",
    close: false
  });
  if (!opts.title) {
    el.querySelector(".wb-modal")?.setAttribute(
      "aria-labelledby",
      "confirm-msg"
    );
  }
  const confirmBtn = el.querySelector<HTMLButtonElement>("#btn-confirm-exec");
  const cancelBtn = el.querySelector<HTMLButtonElement>("#btn-confirm-cancel");
  if (confirmBtn) {
    confirmBtn.onclick = function () {
      // 弹窗有 200ms 淡出，淡出期间按钮仍可点击，避免双击重复执行
      if (confirmBtn.disabled) return;
      confirmBtn.disabled = true;
      closeModal(el);
      cb();
    };
  }
  if (cancelBtn) {
    cancelBtn.onclick = function () {
      closeModal(el);
    };
  }
  return el;
}

export function confirmAction(
  msg: string,
  cb: () => void,
  opts?: ConfirmOptions
): HTMLDivElement {
  return confirmDialog(msg, cb, opts);
}

export function showModal(html: string, opts?: ModalOptions): HTMLDivElement;
export function showModal(
  html: string,
  wide?: boolean,
  opts?: ModalOptions
): HTMLDivElement;
export function showModal(
  html: string,
  wideOrOpts: boolean | ModalOptions = false,
  maybeOpts: ModalOptions = {}
): HTMLDivElement {
  const opts =
    typeof wideOrOpts === "object" && wideOrOpts !== null
      ? wideOrOpts
      : maybeOpts;
  const wide = typeof wideOrOpts === "boolean" ? wideOrOpts : false;
  const size: ModalSize = opts.size || (wide ? "lg" : "md");
  const reduceMotion = prefersReducedMotion();
  const el = document.createElement("div") as ModalElement;
  el.className =
    "fixed inset-0 flex items-center justify-center bg-scrim-soft backdrop-blur-sm";
  if (!reduceMotion) {
    el.style.transition =
      "opacity var(--wb-motion-base) var(--wb-ease-standard)";
  }
  el.style.opacity = reduceMotion ? "1" : "0";

  // 只有按下和松开都落在遮罩本身才关闭，避免拖选文本误关
  let downOnOverlay = false;
  let upOnOverlay = false;
  el.addEventListener("mousedown", function (e) {
    downOnOverlay = e.target === el;
  });
  el.addEventListener("mouseup", function (e) {
    upOnOverlay = e.target === el;
  });
  el.onclick = function (e) {
    if (e.target === el && downOnOverlay && upOnOverlay) closeModal(el);
    downOnOverlay = false;
    upOnOverlay = false;
  };
  el.addEventListener("click", function (e) {
    const target = e.target instanceof Element ? e.target : null;
    if (target && target.closest("[data-modal-close]")) {
      e.preventDefault();
      closeModal(el);
    }
  });

  // 关闭后把焦点还给打开弹窗的元素
  el._prevFocus = document.activeElement;
  el.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeModal(el);
      return;
    }
    if (e.key !== "Tab") return;
    const items = modalFocusables(el);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  const cardClass =
    "wb-card wb-card-overlay wb-modal wb-concentric wb-modal-" +
    size +
    (opts.fill ? " wb-modal-fill" : "");
  el.innerHTML =
    '<div class="' +
    cardClass +
    '" role="dialog" aria-modal="true"' +
    (reduceMotion
      ? ""
      : ' style="opacity:0;transform:scale(.95);transition:opacity var(--wb-motion-base) var(--wb-ease-standard),transform var(--wb-motion-slow) var(--wb-ease-smooth)"') +
    '><div class="wb-modal-content">' +
    html +
    "</div></div>";
  document.body.appendChild(el);
  markLayer(el, "modal", getConfig().zIndex.modal);
  // 先提交初始样式，确保后续 rAF 修改能触发过渡动画
  el.getBoundingClientRect();
  lockScroll();

  function focusInitial(): void {
    const preferred = el.querySelector<HTMLElement>("[data-autofocus]");
    if (preferred) {
      preferred.focus();
    } else {
      const items = modalFocusables(el);
      if (items.length) items[0].focus();
    }
  }

  if (reduceMotion) {
    if (el.firstElementChild) {
      (el.firstElementChild as HTMLElement).style.opacity = "1";
      (el.firstElementChild as HTMLElement).style.transform = "scale(1)";
    }
    focusInitial();
  } else {
    requestAnimationFrame(function () {
      el.style.opacity = "1";
      if (el.firstElementChild) {
        const card = el.firstElementChild as HTMLElement;
        card.style.opacity = "1";
        card.style.transform = "scale(1)";
      }
      focusInitial();
    });
  }
  return el;
}

export function closeModal(el: HTMLElement | null): void {
  if (!el || (el as ModalElement)._closing) return;
  (el as ModalElement)._closing = true;
  const reduceMotion = prefersReducedMotion();
  const back = (el as ModalElement)._prevFocus;
  unlockScroll();
  if (reduceMotion) {
    el.style.transition = "none";
    if (el.firstElementChild) {
      (el.firstElementChild as HTMLElement).style.transition = "none";
    }
  } else {
    el.style.transition = "opacity var(--wb-motion-base) var(--wb-ease-exit)";
    if (el.firstElementChild) {
      (el.firstElementChild as HTMLElement).style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit), transform var(--wb-motion-base) var(--wb-ease-exit)";
    }
  }
  el.style.opacity = "0";
  if (el.firstElementChild) {
    const card = el.firstElementChild as HTMLElement;
    card.style.opacity = "0";
    card.style.transform = "scale(.95)";
  }
  setTimeout(function () {
    el.remove();
  }, motionDuration(200));
  if (
    back &&
    document.contains(back) &&
    typeof (back as HTMLElement).focus === "function"
  ) {
    (back as HTMLElement).focus();
  }
}
