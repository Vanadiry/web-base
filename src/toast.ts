import { getConfig } from "./config";
import { t } from "./i18n";
import { iconSrc } from "./icons";
import { markLayer } from "./layers";
import {
  escapeHtml,
  motionDuration,
  motionEasing,
  prefersReducedMotion
} from "./utils";

export interface ToastOptions {
  title: string;
  body?: string;
  titleClass?: string;
  bodyClass?: string;
  /** 自动关闭时间（秒），0 表示常驻 */
  duration?: number;
  replace?: boolean;
  closable?: boolean;
  merge?: boolean;
}

export interface ToastUpdate {
  title?: string;
  body?: string;
  titleClass?: string;
  bodyClass?: string;
}

export type ToastLevel =
  | "ok"
  | "success"
  | "warn"
  | "warning"
  | "err"
  | "error"
  | "info"
  | "progress";

export interface ToastHandle {
  el: HTMLDivElement;
  key: string;
  bump: () => void;
  update: (next: ToastUpdate) => void;
  setProgress: (done: number, total?: number) => ToastHandle;
  startCountdown: (seconds: number, onDone?: () => void) => void;
  setAutoClose: (seconds: number) => void;
  setVisible: (visible: boolean) => void;
  done: (
    body?: string,
    level?: ToastLevel | boolean,
    ttl?: number,
    title?: string
  ) => void;
  addClose: () => void;
  close: () => void;
  closed: () => boolean;
}

interface ToastElement extends HTMLDivElement {
  _toastMoveAnim?: Animation | null;
}

interface ToastRegionElement extends HTMLDivElement {
  _toastSizeLocks?: number;
}

let toastStack: ToastHandle[] = [];
let currentToast: ToastHandle | null = null;
let toastRegion: ToastRegionElement | null = null;
let toastStackEl: HTMLDivElement | null = null;
let toastScrollRaf = 0;

const TOAST_LEVELS: Record<
  string,
  { head: string; body: string; titleKey: string; ttl: number }
> = {
  ok: {
    head: "bg-toast-success",
    body: "bg-toast-success/80",
    titleKey: "common.success",
    ttl: 5
  },
  success: {
    head: "bg-toast-success",
    body: "bg-toast-success/80",
    titleKey: "common.success",
    ttl: 5
  },
  warn: {
    head: "bg-toast-warning",
    body: "bg-toast-warning/80",
    titleKey: "common.warning",
    ttl: 8
  },
  warning: {
    head: "bg-toast-warning",
    body: "bg-toast-warning/80",
    titleKey: "common.warning",
    ttl: 8
  },
  err: {
    head: "bg-toast-error",
    body: "bg-toast-error/80",
    titleKey: "common.error",
    ttl: 0
  },
  error: {
    head: "bg-toast-error",
    body: "bg-toast-error/80",
    titleKey: "common.error",
    ttl: 0
  },
  info: {
    head: "bg-toast-progress",
    body: "bg-toast-progress/80",
    titleKey: "common.info",
    ttl: 5
  },
  progress: {
    head: "bg-toast-progress",
    body: "bg-toast-progress/80",
    titleKey: "common.info",
    ttl: 5
  }
};

function ensureToastRegion(): ToastRegionElement {
  if (toastRegion && document.body.contains(toastRegion)) return toastRegion;
  const region = document.createElement("div") as ToastRegionElement;
  region.id = "toast-region";
  region.className = "toast-region";
  const stack = document.createElement("div");
  stack.id = "toast-stack";
  stack.className = "toast-stack";
  region.appendChild(stack);
  region.addEventListener("scroll", scheduleToastScrollable);
  document.body.appendChild(region);
  markLayer(region, "toast", getConfig().zIndex.toast);
  toastRegion = region;
  toastStackEl = stack;
  window.addEventListener("resize", refreshToastScrollable);
  document.addEventListener("visibilitychange", scheduleToastScrollable);
  return region;
}

function refreshToastScrollable(): void {
  const region = toastRegion;
  if (!region || !document.body.contains(region)) return;
  region.classList.toggle(
    "is-scrollable",
    region.scrollHeight > region.clientHeight + 1
  );
  refreshToastVisibility();
}

function refreshToastVisibility(): void {
  const region = toastRegion;
  const stack = toastStackEl;
  if (!region || !stack) return;
  const pageVisible = document.visibilityState !== "hidden";
  const viewTop = region.scrollTop;
  const viewBottom = viewTop + region.clientHeight;
  toastStack.forEach(function (item) {
    if (item.closed()) return;
    // 被 CSS 隐藏（例如任务遮罩期间隐藏的任务 Toast）时保持可见状态，避免恢复后倒计时无法启动
    if (item.el.offsetHeight <= 0) return;
    const top = stack.offsetTop + item.el.offsetTop;
    const bottom = top + item.el.offsetHeight;
    const fullyVisible =
      item.el.offsetHeight > 0 &&
      top >= viewTop - 1 &&
      bottom <= viewBottom + 1;
    item.setVisible(pageVisible && fullyVisible);
  });
}

function scheduleToastScrollable(): void {
  if (toastScrollRaf) return;
  toastScrollRaf = requestAnimationFrame(function () {
    toastScrollRaf = 0;
    refreshToastScrollable();
  });
}

function refreshToastLayout(toastEl?: HTMLElement): void {
  requestAnimationFrame(function () {
    const region = toastRegion;
    const stack = toastStackEl;
    if (!region || !stack) return;
    if (toastEl && region.scrollHeight > region.clientHeight + 1) {
      const top = stack.offsetTop + toastEl.offsetTop;
      const bottom = top + toastEl.offsetHeight;
      const pad = parseFloat(getComputedStyle(stack).paddingBottom) || 0;
      const viewTop = region.scrollTop;
      const viewBottom = viewTop + region.clientHeight;
      if (bottom + pad > viewBottom) {
        region.scrollTop = bottom + pad - region.clientHeight;
      } else if (top < viewTop) {
        region.scrollTop = top;
      }
    }
    refreshToastScrollable();
  });
}

function lockToastRegionSize(region: ToastRegionElement): void {
  if (!region._toastSizeLocks) region._toastSizeLocks = 0;
  if (region._toastSizeLocks === 0) {
    // 内容未溢出时，动画期间锁定容器高度，避免容器先收缩把顶部 toast 裁掉
    region.style.height = region.getBoundingClientRect().height + "px";
    region.style.justifyContent = "flex-end";
  }
  region._toastSizeLocks++;
  setTimeout(function () {
    region._toastSizeLocks = (region._toastSizeLocks || 1) - 1;
    if (region._toastSizeLocks <= 0) {
      region._toastSizeLocks = 0;
      region.style.height = "";
      region.style.justifyContent = "";
      refreshToastLayout();
    }
  }, 350);
}

function collectToastMovePositions(
  skipEl?: ToastElement
): Array<{ el: ToastElement; top: number }> {
  const stack = toastStackEl;
  const moving: Array<{ el: ToastElement; top: number }> = [];
  if (!stack) return moving;
  toastStack.forEach(function (item) {
    const itemEl = item.el as ToastElement;
    if (itemEl === skipEl || item.closed()) return;
    if (itemEl.parentNode !== stack) return;
    const top = itemEl.getBoundingClientRect().top;
    if (itemEl._toastMoveAnim) {
      itemEl._toastMoveAnim.cancel();
      itemEl._toastMoveAnim = null;
    }
    moving.push({ el: itemEl, top: top });
  });
  return moving;
}

function animateToastMove(
  moving: Array<{ el: ToastElement; top: number }>
): void {
  if (!moving.length || prefersReducedMotion()) return;
  moving.forEach(function (item) {
    const newTop = item.el.getBoundingClientRect().top;
    const delta = item.top - newTop;
    if (Math.abs(delta) < 0.5) return;
    const anim = item.el.animate(
      [
        { transform: "translateY(" + delta + "px)" },
        { transform: "translateY(0)" }
      ],
      {
        duration: 300,
        easing: motionEasing("smooth")
      }
    );
    item.el._toastMoveAnim = anim;
    anim.onfinish = function () {
      if (item.el._toastMoveAnim === anim) item.el._toastMoveAnim = null;
    };
    anim.oncancel = function () {
      if (item.el._toastMoveAnim === anim) item.el._toastMoveAnim = null;
    };
  });
}

function toastAnimateOut(el: ToastElement): void {
  const stack = toastStackEl;
  if (!stack) return;
  const region = toastRegion;
  if (region && region.scrollHeight <= region.clientHeight + 1) {
    lockToastRegionSize(region);
  }
  const moving = collectToastMovePositions(el);
  const rect = el.getBoundingClientRect();
  if (el._toastMoveAnim) {
    el._toastMoveAnim.cancel();
    el._toastMoveAnim = null;
  }
  const reduceMotion = prefersReducedMotion();
  el.style.transition = reduceMotion
    ? "none"
    : "opacity var(--wb-motion-base) var(--wb-ease-exit), transform var(--wb-motion-base) var(--wb-ease-exit)";
  el.style.position = "fixed";
  el.style.left = rect.left + "px";
  el.style.top = rect.top + "px";
  el.style.width = rect.width + "px";
  el.style.right = "auto";
  el.style.bottom = "auto";
  el.style.margin = "0";
  // 退场 toast 放到其余 toast 下方，避免移动中的 toast 从它下面穿过时被遮挡
  el.style.zIndex = String(Math.max(0, getConfig().zIndex.toast - 1));
  el.style.pointerEvents = "none";
  document.body.appendChild(el);
  void el.offsetWidth;
  el.style.opacity = "0";
  el.style.transform = "translateY(8px)";

  animateToastMove(moving);
}

export function createToast(options: ToastOptions): ToastHandle {
  const region = ensureToastRegion();
  markLayer(region, "toast", getConfig().zIndex.toast);
  const titleClass = options.titleClass || "bg-toast-progress";
  const bodyClass = options.bodyClass || "bg-toast-progress/80";
  let autoCloseSec =
    options.duration === undefined
      ? getConfig().toast.defaultDuration / 1000
      : options.duration;
  const replace = options.replace;
  const closable = options.closable !== false;
  const merge = !!options.merge;
  const mergeKey = merge
    ? titleClass + "\n" + options.title + "\n" + (options.body || "")
    : "";
  if (merge) {
    for (let i = toastStack.length - 1; i >= 0; i--) {
      const existing = toastStack[i];
      if (!existing.closed() && existing.key === mergeKey) {
        existing.bump();
        return existing;
      }
    }
  }
  if (replace !== false && currentToast) {
    currentToast.close();
    currentToast = null;
  }
  // 超出最大同时显示数量时关闭最早的 Toast；配置为 0 或负数表示不限制
  const maxVisible = Math.floor(getConfig().toast.maxVisible);
  if (maxVisible > 0) {
    const active = toastStack.filter(function (item) {
      return !item.closed();
    });
    const overflow = active.length - maxVisible + 1;
    for (let i = 0; i < overflow; i++) {
      active[i].close();
    }
  }
  const reduceMotion = prefersReducedMotion();
  const el = document.createElement("div") as ToastElement;
  el.className =
    "toast-card shrink-0 min-w-[240px] max-w-full rounded-control overflow-hidden text-sm";
  if (!reduceMotion) {
    el.style.transition =
      "opacity var(--wb-motion-base) var(--wb-ease-standard), transform var(--wb-motion-slow) var(--wb-ease-smooth)";
  }
  el.style.opacity = reduceMotion ? "1" : "0";
  el.style.transform = reduceMotion
    ? "translateY(0)"
    : "translateY(12px) scale(0.96)";
  const countHTML = merge
    ? '<span class="toast-count text-xs font-semibold opacity-80 shrink-0" style="display:none"></span>'
    : "";
  const closeHTML = closable
    ? '<button type="button" data-toast-close aria-label="' +
      escapeHtml(t("common.close")) +
      '" class="cursor-pointer text-white opacity-60 hover:opacity-100 border-0 bg-transparent p-0 shrink-0 w-6 h-6 -my-1 flex items-center justify-center"><img src="' +
      escapeHtml(iconSrc("close", "svg/close.svg")) +
      '" alt="" draggable="false" class="block w-4 h-4"></button>'
    : "";
  const rightHTML =
    countHTML || closeHTML
      ? '<span class="flex items-center gap-2 shrink-0">' +
        countHTML +
        closeHTML +
        "</span>"
      : "";
  el.innerHTML =
    '<div data-toast-head class="' +
    titleClass +
    ' relative text-white font-semibold px-4 py-2 rounded-t-control flex items-center justify-between gap-3">' +
    '<span class="truncate min-w-0 flex-1">' +
    options.title +
    "</span>" +
    rightHTML +
    '<div class="toast-bar" data-toast-bar aria-hidden="true"><div class="toast-bar-fill" data-toast-bar-fill></div></div>' +
    "</div>" +
    (options.body
      ? '<div data-toast-body class="' +
        bodyClass +
        " text-white px-4 py-2 rounded-b-control max-h-[60vh] overflow-y-auto break-words" +
        (titleClass === "bg-toast-success" ? "" : " select-text") +
        '">' +
        options.body +
        "</div>"
      : "");
  // 记录插入前其他 Toast 的位置，插入后让它们平滑上移让位
  const moving = reduceMotion ? [] : collectToastMovePositions();
  toastStackEl!.appendChild(el);
  if (!reduceMotion) {
    // 先提交初始状态，确保后续 rAF 修改能触发入场过渡
    void el.offsetWidth;
    animateToastMove(moving);
    requestAnimationFrame(function () {
      el.style.opacity = "1";
      el.style.transform = "translateY(0) scale(1)";
    });
  }

  let timer: number | null = null;
  let closed = false;
  let barMode = "";
  let countdownMs = 0;
  let remainingMs = 0;
  let startedAt = 0;
  let countdownOnDone: (() => void) | null = null;
  let hovered = false;
  let focused = false;
  let visible = true;
  let currentHeadBg = titleClass;
  let closableNow = closable;

  function cleanup(): void {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    el.remove();
    toastStack = toastStack.filter(function (item) {
      return !item.closed();
    });
    if (currentToast && currentToast.el === el) currentToast = null;
    refreshToastLayout();
  }

  function setToastRole(headBg: string): void {
    const isError = headBg === "bg-toast-error";
    el.setAttribute("role", isError ? "alert" : "status");
    el.setAttribute("aria-live", isError ? "assertive" : "polite");
    el.setAttribute("aria-atomic", "true");
  }
  setToastRole(currentHeadBg);

  function close(): void {
    if (closed) return;
    closed = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    barFill.style.transition = "none";
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (prefersReducedMotion()) {
      cleanup();
      return;
    }
    toastAnimateOut(el);
    scheduleToastScrollable();
    setTimeout(cleanup, motionDuration(300));
  }

  function updateSuccessClick(): void {
    const on = closableNow && currentHeadBg === "bg-toast-success";
    el.style.cursor = on ? "pointer" : "";
    el.onclick = on ? close : null;
  }

  const closeBtn = el.querySelector<HTMLButtonElement>("[data-toast-close]");
  if (closeBtn) {
    closeBtn.onclick = function (e) {
      e.stopPropagation();
      close();
    };
  }
  updateSuccessClick();

  const bar = el.querySelector<HTMLElement>("[data-toast-bar]")!;
  const barFill = el.querySelector<HTMLElement>("[data-toast-bar-fill]")!;

  function showBar(mode: string): void {
    bar.classList.add("is-active");
    barMode = mode;
    barFill.style.transition =
      mode === "progress" && !prefersReducedMotion()
        ? "transform var(--wb-motion-base) linear"
        : "none";
    if (mode === "progress") {
      bar.removeAttribute("aria-hidden");
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-label", t("common.loading"));
      bar.setAttribute("aria-valuemin", "0");
      bar.setAttribute("aria-valuemax", "100");
    } else {
      bar.setAttribute("aria-hidden", "true");
      bar.removeAttribute("role");
      bar.removeAttribute("aria-label");
      bar.removeAttribute("aria-valuemin");
      bar.removeAttribute("aria-valuemax");
      bar.removeAttribute("aria-valuenow");
    }
  }

  function clampRatio(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  function paintCountdown(ratio: number): void {
    barFill.style.transition = "none";
    barFill.style.transform = "scaleX(" + clampRatio(ratio) + ")";
  }

  function pinCountdown(): void {
    if (prefersReducedMotion()) {
      paintCountdown(1);
      return;
    }
    paintCountdown(countdownMs > 0 ? remainingMs / countdownMs : 0);
  }

  function playCountdown(): void {
    if (prefersReducedMotion()) {
      paintCountdown(1);
      return;
    }
    const ratio = clampRatio(countdownMs > 0 ? remainingMs / countdownMs : 0);
    paintCountdown(ratio);
    // 提交起始位置后再切换为线性过渡，避免从上一状态跳变
    void barFill.offsetWidth;
    barFill.style.transition =
      "transform " + Math.max(0, remainingMs) + "ms linear";
    barFill.style.transform = "scaleX(0)";
  }

  function finishCountdown(): void {
    const done = countdownOnDone;
    countdownOnDone = null;
    close();
    if (typeof done === "function") done();
  }

  function armCountdown(): void {
    if (closed) return;
    const shouldRun =
      countdownMs > 0 &&
      remainingMs > 0 &&
      visible &&
      !hovered &&
      !focused &&
      document.visibilityState !== "hidden";
    if (shouldRun) {
      if (!timer) {
        startedAt = Date.now();
        timer = window.setTimeout(function () {
          timer = null;
          finishCountdown();
        }, remainingMs);
        playCountdown();
      }
    } else {
      if (timer) {
        remainingMs -= Date.now() - startedAt;
        if (remainingMs < 0) remainingMs = 0;
        clearTimeout(timer);
        timer = null;
      }
      if (barMode === "countdown") pinCountdown();
      if (countdownMs > 0 && remainingMs <= 0) finishCountdown();
    }
  }

  function onVisibilityChange(): void {
    armCountdown();
  }

  function setProgress(done: number, total?: number): ToastHandle {
    if (closed) return toast;
    let pct =
      total === undefined ? Number(done) : total > 0 ? (done / total) * 100 : 0;
    if (!isFinite(pct)) pct = 0;
    pct = Math.max(0, Math.min(100, pct));
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    countdownMs = 0;
    remainingMs = 0;
    countdownOnDone = null;
    showBar("progress");
    bar.setAttribute("aria-valuenow", String(Math.round(pct)));
    barFill.style.transform = "scaleX(" + pct / 100 + ")";
    return toast;
  }

  function startCountdown(secs: number, onDone?: () => void): void {
    if (!(secs > 0)) return;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    countdownMs = secs * 1000;
    remainingMs = countdownMs;
    startedAt = 0;
    countdownOnDone = typeof onDone === "function" ? onDone : null;
    showBar("countdown");
    pinCountdown();
    armCountdown();
  }

  function setAutoClose(secs: number): void {
    autoCloseSec = secs > 0 ? secs : 0;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (autoCloseSec > 0) {
      startCountdown(autoCloseSec);
      return;
    }
    countdownMs = 0;
    remainingMs = 0;
    startedAt = 0;
    countdownOnDone = null;
    barMode = "";
    barFill.style.transition = "none";
    bar.classList.remove("is-active");
  }

  function setVisible(next: boolean): void {
    if (visible === next) return;
    visible = next;
    armCountdown();
  }

  function armAutoClose(): void {
    if (autoCloseSec > 0) startCountdown(autoCloseSec);
  }

  el.addEventListener("mouseenter", function () {
    hovered = true;
    armCountdown();
  });
  el.addEventListener("mouseleave", function () {
    hovered = false;
    armCountdown();
  });
  el.addEventListener("focusin", function () {
    focused = true;
    armCountdown();
  });
  el.addEventListener("focusout", function (e) {
    focused = el.contains(e.relatedTarget as Node | null);
    armCountdown();
  });
  document.addEventListener("visibilitychange", onVisibilityChange);
  if (autoCloseSec > 0) armAutoClose();

  let count = 1;
  const countEl = merge ? el.querySelector<HTMLElement>(".toast-count") : null;
  function bump(): void {
    count++;
    if (countEl) {
      countEl.textContent = "×" + count;
      countEl.style.display = "";
    }
    if (autoCloseSec > 0) armAutoClose();
    if (!prefersReducedMotion()) {
      el.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-4px)" },
          { transform: "translateX(4px)" },
          { transform: "translateX(-3px)" },
          { transform: "translateX(3px)" },
          { transform: "translateX(0)" }
        ],
        { duration: 300, easing: motionEasing("standard") }
      );
    }
    refreshToastLayout(el);
  }

  const toast: ToastHandle = {
    el: el,
    key: mergeKey,
    bump: bump,
    update: function (next: ToastUpdate) {
      if (closed) return;
      const head = el.querySelector<HTMLElement>("[data-toast-head]")!;
      const bodyEl = el.querySelector<HTMLElement>("[data-toast-body]");
      if (next.titleClass) {
        head.className =
          next.titleClass +
          " relative text-white font-semibold px-4 py-2 rounded-t-control flex items-center justify-between gap-3";
        currentHeadBg = next.titleClass;
        setToastRole(next.titleClass);
        updateSuccessClick();
      }
      if (next.bodyClass && bodyEl) {
        bodyEl.className =
          next.bodyClass +
          " text-white px-4 py-2 rounded-b-control max-h-[60vh] overflow-y-auto break-words" +
          ((next.titleClass || currentHeadBg) === "bg-toast-success"
            ? ""
            : " select-text");
      }
      if (next.title !== undefined) {
        const titleEl = head.querySelector("span:first-child");
        if (titleEl) titleEl.textContent = next.title;
      }
      if (next.body !== undefined && bodyEl) bodyEl.innerHTML = next.body;
    },
    setProgress: setProgress,
    startCountdown: startCountdown,
    setAutoClose: setAutoClose,
    setVisible: setVisible,
    done: function (body, level, ttl, title) {
      if (typeof level === "boolean") {
        level = level ? "err" : "ok";
        ttl = undefined;
        title = undefined;
      }
      const levelKey = level || "ok";
      const style = TOAST_LEVELS[levelKey] || TOAST_LEVELS.ok;
      const seconds = ttl === undefined || ttl === null ? style.ttl : ttl;
      const nextTitle = title || t(style.titleKey);
      if (closed) {
        createToast({
          title: nextTitle,
          body: body || "",
          titleClass: style.head,
          bodyClass: style.body,
          duration: seconds
        });
        return;
      }
      toast.update({
        title: nextTitle,
        body: body || "",
        titleClass: style.head,
        bodyClass: style.body
      });
      setAutoClose(seconds);
      refreshToastLayout(el);
    },
    addClose: function () {
      const titleBar = el.querySelector<HTMLElement>("[data-toast-head]")!;
      if (!titleBar.querySelector("[data-toast-close]")) {
        const xBtn = document.createElement("button");
        xBtn.type = "button";
        xBtn.setAttribute("data-toast-close", "");
        xBtn.setAttribute("aria-label", t("common.close"));
        xBtn.className =
          "cursor-pointer text-white opacity-60 hover:opacity-100 border-0 bg-transparent p-0 shrink-0 w-6 h-6 -my-1 flex items-center justify-center";
        xBtn.innerHTML =
          '<img src="' +
          escapeHtml(iconSrc("close", "svg/close.svg")) +
          '" alt="" draggable="false" class="block w-4 h-4">';
        xBtn.onclick = function (e) {
          e.stopPropagation();
          close();
        };
        titleBar.appendChild(xBtn);
      }
      closableNow = true;
      updateSuccessClick();
    },
    close: close,
    closed: function () {
      return closed;
    }
  };
  toastStack.push(toast);
  currentToast = toast;
  refreshToastLayout(el);

  return toast;
}

export function showError(msg: string): ToastHandle {
  return createToast({
    title: t("common.error"),
    body: msg,
    titleClass: "bg-toast-error",
    bodyClass: "bg-toast-error/80",
    duration: 0,
    replace: false,
    closable: true,
    merge: true
  });
}

export function showWarn(msg: string): ToastHandle {
  return createToast({
    title: t("common.warning"),
    body: msg,
    titleClass: "bg-toast-warning",
    bodyClass: "bg-toast-warning/80",
    duration: 8,
    replace: false,
    closable: true,
    merge: true
  });
}

export function showInfo(msg: string): ToastHandle {
  return createToast({
    title: t("common.info"),
    body: msg,
    titleClass: "bg-toast-progress",
    bodyClass: "bg-toast-progress/80",
    duration: 5,
    replace: false
  });
}

export function showSuccess(msg: string): ToastHandle {
  return createToast({
    title: t("common.success"),
    body: msg,
    titleClass: "bg-toast-success",
    bodyClass: "bg-toast-success/80",
    duration: 5
  });
}

export function showLoading(title?: string, body?: string): ToastHandle {
  return createToast({
    title: title || t("common.loading"),
    body: body || "",
    titleClass: "bg-toast-progress",
    bodyClass: "bg-toast-progress/80",
    duration: 0
  });
}
