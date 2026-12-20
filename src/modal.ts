import { getConfig } from "./config";
import { t } from "./i18n";
import { escapeHtml, motionDuration, prefersReducedMotion } from "./utils";

export interface ModalOptions {
  fill?: boolean;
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

export function confirmDialog(
  msg: string,
  cb: () => void,
  opts: ConfirmOptions = {}
): HTMLDivElement {
  const title = opts.title
    ? '<div class="text-base font-bold mb-2">' +
      escapeHtml(opts.title) +
      "</div>"
    : "";
  const okText = opts.okText || t("common.confirm");
  const okClass = opts.danger
    ? "bg-danger hover:opacity-90"
    : "bg-primary-solid hover:opacity-90";
  const el = showModal(
    "<div>" +
      title +
      '<p id="confirm-msg" class="text-sm mb-4 leading-relaxed whitespace-pre-line min-h-0 overflow-y-auto thin-scroll">' +
      escapeHtml(msg) +
      "</p>" +
      '<div class="flex gap-2">' +
      '<button id="btn-confirm-cancel" type="button" data-autofocus class="flex-1 px-4 py-1.5 rounded-control border border-bord bg-transparent text-sub text-sm cursor-pointer hover:bg-active hover:text-text">' +
      escapeHtml(t("common.cancel")) +
      "</button>" +
      '<button id="btn-confirm-exec" type="button" class="flex-1 px-4 py-1.5 rounded-control text-white text-sm font-semibold cursor-pointer border-0 ' +
      okClass +
      '">' +
      escapeHtml(okText) +
      "</button>" +
      "</div>" +
      "</div>"
  );
  el.firstElementChild?.setAttribute("aria-labelledby", "confirm-msg");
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

export function showModal(
  html: string,
  wide = false,
  opts: ModalOptions = {}
): HTMLDivElement {
  const reduceMotion = prefersReducedMotion();
  const el = document.createElement("div") as ModalElement;
  el.style.zIndex = String(getConfig().zIndex.modal);
  el.className =
    "fixed inset-0 flex items-center justify-center bg-scrim-soft backdrop-blur-sm" +
    (reduceMotion ? "" : " transition-opacity duration-200");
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

  const size = opts.fill
    ? "w-[min(800px,calc(100vw-32px))] h-[85vh]"
    : wide
      ? "w-[min(800px,calc(100vw-32px))]"
      : "w-[min(520px,calc(100vw-32px))]";
  const cardCls = opts.fill
    ? "flex flex-col overflow-hidden"
    : "max-h-[85vh] overflow-y-auto";
  el.innerHTML =
    '<div class="bg-surface-alt border border-bord rounded-card p-4 ' +
    size +
    " " +
    cardCls +
    " shadow-overlay" +
    (reduceMotion ? "" : " transition-all duration-200") +
    '" role="dialog" aria-modal="true"' +
    (reduceMotion ? "" : ' style="opacity:0;transform:scale(.95)"') +
    ">" +
    html +
    "</div>";
  document.body.appendChild(el);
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
