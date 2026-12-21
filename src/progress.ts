import { getConfig } from "./config";
import { t } from "./i18n";
import { markLayer } from "./layers";
import { lockScroll, modalFocusables, unlockScroll } from "./modal";
import { escapeHtml, motionDuration, prefersReducedMotion } from "./utils";

export type ProgressMode = "exclusive" | "topbar";

export type ProgressTone = "progress" | "success" | "warning" | "error";

export interface ProgressPanelOptions {
  title: string;
  /** 独占全屏或仅覆盖顶栏下方；默认 exclusive */
  mode?: ProgressMode;
  /** topbar 模式下覆盖区域的顶部偏移，默认 var(--topbar-h, 0px) */
  topOffset?: string;
  percent?: number;
  status?: string;
  detail?: string;
  tone?: ProgressTone;
  /** 传入时显示终止按钮，接收点击回调 */
  cancel?: (() => void | Promise<void>) | null;
  cancelText?: string;
  wide?: boolean;
  zIndex?: number;
  /** topbar 模式下设为 inert 的内容区；默认 #page-scroll，传 null 禁用 */
  inertTarget?: HTMLElement | string | null;
  onClose?: () => void;
}

export interface ProgressHandle {
  el: HTMLDivElement;
  setTitle: (title: string) => void;
  setStatus: (text: string) => void;
  setDetail: (text: string) => void;
  setPercent: (percent: number) => void;
  setProgress: (percent: number, detail?: string) => void;
  setTone: (tone: ProgressTone) => void;
  setColor: (color: string) => void;
  close: () => void;
  closed: () => boolean;
}

const TONE_CLASSES: Record<ProgressTone, string> = {
  progress: "progress-tone-progress",
  success: "progress-tone-success",
  warning: "progress-tone-warning",
  error: "progress-tone-error"
};

let progressSeq = 0;

function clampPercent(value: number): number {
  if (!isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function resolveInertTarget(
  target: HTMLElement | string | null | undefined
): HTMLElement | null {
  if (target === null) return null;
  if (target === undefined) return document.getElementById("page-scroll");
  if (typeof target === "string") {
    try {
      return document.querySelector<HTMLElement>(target);
    } catch (_) {
      return null;
    }
  }
  return target;
}

export function createProgressPanel(
  options: ProgressPanelOptions
): ProgressHandle {
  const id = ++progressSeq;
  const mode: ProgressMode = options.mode || "exclusive";
  const reduceMotion = prefersReducedMotion();
  const titleId = "wb-progress-title-" + id;
  const statusId = "wb-progress-status-" + id;
  const detailId = "wb-progress-detail-" + id;
  const prevFocus = document.activeElement;
  let currentPercent = clampPercent(options.percent ?? 0);
  let currentDetail = options.detail || "";
  let currentTone: ProgressTone = options.tone || "progress";
  let isClosed = false;

  const overlay = document.createElement("div");
  overlay.className = "progress-overlay progress-overlay-" + mode;
  if (mode === "topbar") {
    overlay.style.setProperty(
      "--wb-progress-top",
      options.topOffset || "var(--topbar-h, 0px)"
    );
  }
  if (reduceMotion) {
    overlay.style.opacity = "1";
  } else {
    overlay.style.opacity = "0";
  }

  const cardClass =
    "progress-card" + (options.wide ? " progress-card-wide" : "");
  const cancelText = options.cancelText || t("common.cancel");
  const cancelHtml = options.cancel
    ? '<button type="button" class="wb-btn wb-btn-lg wb-btn-danger-outline progress-cancel" data-progress-cancel>' +
      escapeHtml(cancelText) +
      "</button>"
    : "";

  overlay.innerHTML =
    '<div class="' +
    cardClass +
    '" role="dialog" aria-modal="' +
    (mode === "exclusive" ? "true" : "false") +
    '" aria-labelledby="' +
    titleId +
    '" aria-describedby="' +
    detailId +
    '" tabindex="-1"' +
    (reduceMotion ? "" : ' style="opacity:0;transform:scale(.95)"') +
    ">" +
    '<h3 class="progress-title" id="' +
    titleId +
    '">' +
    escapeHtml(options.title) +
    "</h3>" +
    '<p class="progress-status" id="' +
    statusId +
    '">' +
    escapeHtml(options.status || "") +
    "</p>" +
    '<div class="progress-track" role="progressbar" aria-labelledby="' +
    titleId +
    '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
    currentPercent +
    '" aria-valuetext="' +
    escapeHtml(currentDetail || currentPercent + "%") +
    '">' +
    '<div class="progress-fill ' +
    TONE_CLASSES[currentTone] +
    '" style="width:' +
    currentPercent +
    '%"></div>' +
    "</div>" +
    '<div class="progress-detail" id="' +
    detailId +
    '">' +
    escapeHtml(currentDetail) +
    "</div>" +
    cancelHtml +
    "</div>";

  const card = overlay.querySelector<HTMLDivElement>(".progress-card")!;
  const titleEl = overlay.querySelector<HTMLElement>(".progress-title")!;
  const statusEl = overlay.querySelector<HTMLElement>(".progress-status")!;
  const track = overlay.querySelector<HTMLElement>(".progress-track")!;
  const fill = overlay.querySelector<HTMLElement>(".progress-fill")!;
  const detailEl = overlay.querySelector<HTMLElement>(".progress-detail")!;
  const cancelBtn = overlay.querySelector<HTMLButtonElement>(
    "[data-progress-cancel]"
  );

  const inerted: Element[] = [];

  document.body.appendChild(overlay);
  markLayer(overlay, "progress", options.zIndex ?? getConfig().zIndex.progress);

  if (mode === "exclusive") {
    // 独占模式把背景节点全部设为 inert，避免焦点和辅助技术进入下层界面
    Array.prototype.forEach.call(
      document.body.children,
      function (node: Element) {
        if (node === overlay || node.hasAttribute("inert")) return;
        const layer = (node as HTMLElement).dataset.wbLayer;
        if (layer === "toast" || layer === "tooltip") return;
        node.setAttribute("inert", "");
        inerted.push(node);
      }
    );
  } else {
    const target = resolveInertTarget(options.inertTarget);
    if (target && !target.hasAttribute("inert")) {
      target.setAttribute("inert", "");
      inerted.push(target);
    }
  }

  lockScroll();

  function syncAria(): void {
    track.setAttribute("aria-valuenow", String(currentPercent));
    track.setAttribute("aria-valuetext", currentDetail || currentPercent + "%");
  }

  function setTitle(title: string): void {
    titleEl.textContent = title || "";
  }

  function setStatus(text: string): void {
    statusEl.textContent = text || "";
  }

  function setDetail(text: string): void {
    currentDetail = text || "";
    detailEl.textContent = currentDetail;
    syncAria();
  }

  function setPercent(percent: number): void {
    currentPercent = clampPercent(percent);
    fill.style.width = currentPercent + "%";
    syncAria();
  }

  function setProgress(percent: number, detail?: string): void {
    setPercent(percent);
    if (detail !== undefined) setDetail(detail);
  }

  function setTone(tone: ProgressTone): void {
    currentTone = TONE_CLASSES[tone] ? tone : "progress";
    Object.keys(TONE_CLASSES).forEach(function (key) {
      fill.classList.remove(TONE_CLASSES[key as ProgressTone]);
    });
    fill.classList.add(TONE_CLASSES[currentTone]);
    fill.style.background = "";
  }

  function setColor(color: string): void {
    fill.style.background = color || "";
  }

  function close(): void {
    if (isClosed) return;
    isClosed = true;
    unlockScroll();
    inerted.forEach(function (node) {
      node.removeAttribute("inert");
    });
    if (reduceMotion) {
      overlay.style.transition = "none";
      card.style.transition = "none";
    } else {
      overlay.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit)";
      card.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit), transform var(--wb-motion-base) var(--wb-ease-exit)";
    }
    overlay.style.opacity = "0";
    card.style.opacity = "0";
    card.style.transform = "scale(.95)";
    setTimeout(function () {
      overlay.remove();
    }, motionDuration(200));
    if (
      prevFocus &&
      document.contains(prevFocus) &&
      typeof (prevFocus as HTMLElement).focus === "function"
    ) {
      (prevFocus as HTMLElement).focus({ preventScroll: true });
    }
    if (options.onClose) options.onClose();
  }

  if (cancelBtn && options.cancel) {
    cancelBtn.onclick = function () {
      if (cancelBtn.disabled) return;
      cancelBtn.disabled = true;
      const cancel = options.cancel!;
      try {
        const result = cancel();
        if (result && typeof (result as Promise<void>).catch === "function") {
          (result as Promise<void>).catch(function () {
            cancelBtn.disabled = false;
          });
        }
      } catch (_) {
        cancelBtn.disabled = false;
      }
    };
  }

  if (mode === "exclusive") {
    overlay.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      const items = modalFocusables(overlay);
      if (!items.length) {
        e.preventDefault();
        card.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === card)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  // 先提交初始样式，确保后续 rAF 修改能触发过渡动画
  overlay.getBoundingClientRect();
  if (reduceMotion) {
    card.style.opacity = "1";
    card.style.transform = "scale(1)";
    card.focus({ preventScroll: true });
  } else {
    requestAnimationFrame(function () {
      if (isClosed) return;
      overlay.style.opacity = "1";
      card.style.opacity = "1";
      card.style.transform = "scale(1)";
      card.focus({ preventScroll: true });
    });
  }

  return {
    el: overlay,
    setTitle: setTitle,
    setStatus: setStatus,
    setDetail: setDetail,
    setPercent: setPercent,
    setProgress: setProgress,
    setTone: setTone,
    setColor: setColor,
    close: close,
    closed: function () {
      return isClosed;
    }
  };
}
