import { getConfig } from "./config";
import { t } from "./i18n";
import { iconSrc } from "./icons";
import { markLayer } from "./layers";
import { modalFocusables } from "./modal";
import { escapeAttr, motionEasing, prefersReducedMotion } from "./utils";

type FloatingKind = "tooltip" | "card";
type FloatingSide = "top" | "bottom" | "left" | "right";

export type FloatingPlacement = "auto" | FloatingSide;
export type FloatingAlign = "start" | "center" | "end";

interface FloatingLayoutOptions {
  placement?: FloatingPlacement;
  align?: FloatingAlign;
  width?: number | string;
  id?: string;
  ariaLabel?: string;
}

interface FloatingInstance {
  el: HTMLDivElement;
  kind: FloatingKind;
  interactive: boolean;
  placement: FloatingPlacement;
  align: FloatingAlign;
  visible: boolean;
  anchor: Element | null;
  enterX: string;
  enterY: string;
  anim: Animation | null;
  parent: FloatingInstance | null;
}

let hoverInstance: FloatingInstance | null = null;
let openInstances: FloatingInstance[] = [];
let openListenersBound = false;
let repositionRaf = 0;
let floatingIdSeq = 0;

const ENTER_DURATION = 200;
const EXIT_DURATION = 120;

function nextFloatingId(prefix = "wb-floating"): string {
  floatingIdSeq += 1;
  return prefix + "-" + floatingIdSeq;
}

function idleTransform(): string {
  return "translate(0px, 0px) scale(1)";
}

function hiddenTransform(inst: FloatingInstance): string {
  return "translate(" + inst.enterX + ", " + inst.enterY + ") scale(0.98)";
}

function closeButtonHtml(): string {
  const label = t("common.close");
  return (
    '<button type="button" class="wb-floating-close wb-tooltip-close" data-wb-floating-close data-wb-tooltip-close aria-label="' +
    escapeAttr(label) +
    '" title="' +
    escapeAttr(label) +
    '"><img src="' +
    escapeAttr(iconSrc("close", "svg/close.svg")) +
    '" alt="" draggable="false"></button>'
  );
}

function normalizeWidth(width: number | string | undefined): string {
  if (width === undefined || width === null) return "";
  if (typeof width === "number") {
    return isFinite(width) && width > 0 ? width + "px" : "";
  }
  return String(width).trim();
}

function createInstance(
  kind: FloatingKind,
  interactive: boolean,
  parent: FloatingInstance | null = null,
  options: FloatingLayoutOptions = {}
): FloatingInstance {
  const el = document.createElement("div");
  el.className =
    kind === "card"
      ? "wb-card wb-card-overlay wb-floating-card fixed"
      : "wb-tooltip fixed bg-surface-raised text-xs text-sub rounded-control px-3 py-2 shadow-overlay" +
        (interactive ? " wb-tooltip-pinned" : " pointer-events-none");
  el.setAttribute("role", kind === "card" ? "dialog" : "tooltip");
  if (kind === "card") {
    el.id = options.id || nextFloatingId("wb-floating-card");
    el.tabIndex = -1;
    if (options.ariaLabel) el.setAttribute("aria-label", options.ariaLabel);
  }
  const width = normalizeWidth(options.width);
  if (width) el.style.width = width;
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  const inst: FloatingInstance = {
    el: el,
    kind: kind,
    interactive: interactive,
    placement: options.placement || "auto",
    align: options.align || (kind === "card" ? "start" : "center"),
    visible: false,
    anchor: null,
    enterX: "0px",
    enterY: "4px",
    anim: null,
    parent: parent
  };
  if (interactive) {
    el.addEventListener("click", function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (
        target &&
        target.closest("[data-wb-floating-close], [data-wb-tooltip-close]")
      ) {
        event.preventDefault();
        event.stopPropagation();
        closeInteractiveInstance(inst, true, true);
      }
    });
  }
  document.body.appendChild(el);
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  return inst;
}

function getHoverInstance(): FloatingInstance {
  if (!hoverInstance || !document.body.contains(hoverInstance.el)) {
    hoverInstance = createInstance("tooltip", false);
  }
  return hoverInstance;
}

function layoutInstance(inst: FloatingInstance, anchor: Element): void {
  const tip = inst.el;
  const margin = 16;
  const gap = 8;
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const maxW = Math.max(0, viewportW - margin * 2);
  const rect = anchor.getBoundingClientRect();

  tip.style.display = "block";
  tip.style.visibility = "hidden";
  tip.style.whiteSpace = "nowrap";
  tip.style.maxWidth = "";
  tip.style.wordBreak = "";
  tip.style.overflowWrap = "";
  tip.style.left = "0px";
  tip.style.top = "0px";
  tip.style.right = "";
  tip.style.bottom = "";
  tip.style.transform = "none";

  if (inst.kind === "card" || inst.interactive) {
    tip.style.whiteSpace = "normal";
    tip.style.overflowWrap = "break-word";
    tip.style.maxWidth = maxW + "px";
  } else {
    const naturalW = tip.getBoundingClientRect().width;
    if (naturalW > maxW) {
      tip.style.whiteSpace = "normal";
      tip.style.overflowWrap = "break-word";
      tip.style.maxWidth = maxW + "px";
    }
  }

  const tipRect = tip.getBoundingClientRect();
  const tipW = tipRect.width;
  const tipH = tipRect.height;
  const spaceTop = rect.top - gap - margin;
  const spaceBottom = viewportH - rect.bottom - gap - margin;
  const spaceLeft = rect.left - gap - margin;
  const spaceRight = viewportW - rect.right - gap - margin;
  const fits: Record<FloatingSide, boolean> = {
    top: spaceTop >= tipH,
    bottom: spaceBottom >= tipH,
    left: spaceLeft >= tipW,
    right: spaceRight >= tipW
  };

  let side: FloatingSide;
  if (inst.placement !== "auto") {
    side = inst.placement;
  } else {
    const prefer: FloatingSide = inst.kind === "card" ? "bottom" : "top";
    const opposite: FloatingSide = prefer === "bottom" ? "top" : "bottom";
    if (fits[prefer]) side = prefer;
    else if (fits[opposite]) side = opposite;
    else side = spaceBottom >= spaceTop ? "bottom" : "top";
  }

  let x = 0;
  let y = 0;
  if (side === "top" || side === "bottom") {
    if (inst.align === "start") x = rect.left;
    else if (inst.align === "end") x = rect.right - tipW;
    else x = rect.left + rect.width / 2 - tipW / 2;
    y = side === "top" ? rect.top - gap - tipH : rect.bottom + gap;
  } else {
    if (inst.align === "start") y = rect.top;
    else if (inst.align === "end") y = rect.bottom - tipH;
    else y = rect.top + rect.height / 2 - tipH / 2;
    x = side === "left" ? rect.left - gap - tipW : rect.right + gap;
  }

  const maxX = Math.max(margin, viewportW - margin - tipW);
  const maxY = Math.max(margin, viewportH - margin - tipH);
  x = Math.min(Math.max(x, margin), maxX);
  y = Math.min(Math.max(y, margin), maxY);

  tip.style.left = x + "px";
  tip.style.top = y + "px";
  tip.style.visibility = "";

  inst.enterX = side === "left" ? "4px" : side === "right" ? "-4px" : "0px";
  inst.enterY = side === "top" ? "4px" : side === "bottom" ? "-4px" : "0px";
  tip.style.setProperty("--wb-tooltip-enter-x", inst.enterX);
  tip.style.setProperty("--wb-tooltip-enter-y", inst.enterY);
}

function animateIn(inst: FloatingInstance): void {
  const el = inst.el;
  const idle = idleTransform();
  const hidden = hiddenTransform(inst);
  el.style.transform = idle;
  el.style.opacity = "1";
  if (inst.anim) {
    inst.anim.cancel();
    inst.anim = null;
  }
  inst.visible = true;
  if (prefersReducedMotion() || typeof el.animate !== "function") return;
  const anim = el.animate(
    [
      { opacity: 0, transform: hidden },
      { opacity: 1, transform: idle }
    ],
    { duration: ENTER_DURATION, easing: motionEasing("enter") }
  );
  inst.anim = anim;
  anim.onfinish = function () {
    if (inst.anim === anim) inst.anim = null;
  };
}

function finishHidden(inst: FloatingInstance): void {
  if (inst.visible) return;
  inst.el.style.display = "none";
  if (inst.interactive) inst.el.remove();
}

function animateOut(inst: FloatingInstance, immediate = false): void {
  const el = inst.el;
  if (!inst.visible) return;
  inst.visible = false;
  if (inst.anim) {
    inst.anim.cancel();
    inst.anim = null;
  }
  const idle = idleTransform();
  const hidden = hiddenTransform(inst);
  el.style.opacity = "0";
  el.style.transform = hidden;
  if (inst.interactive) el.style.pointerEvents = "none";
  if (immediate || prefersReducedMotion() || typeof el.animate !== "function") {
    el.style.display = "none";
    if (inst.interactive) el.remove();
    return;
  }
  const anim = el.animate(
    [
      { opacity: 1, transform: idle },
      { opacity: 0, transform: hidden }
    ],
    { duration: EXIT_DURATION, easing: motionEasing("exit") }
  );
  inst.anim = anim;
  anim.onfinish = function () {
    if (inst.anim === anim) {
      inst.anim = null;
      finishHidden(inst);
    }
  };
  // 页面不可见时动画可能暂停，兜底隐藏元素
  window.setTimeout(function () {
    finishHidden(inst);
  }, EXIT_DURATION + 40);
}

function showHoverInstance(target: Element, content: string): void {
  const inst = getHoverInstance();
  const el = inst.el;
  if (inst.anim) {
    inst.anim.cancel();
    inst.anim = null;
  }
  el.innerHTML = content;
  el.style.opacity = "0";
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  layoutInstance(inst, target);
  inst.anchor = target;
  animateIn(inst);
}

function setTriggerState(
  target: Element,
  inst: FloatingInstance,
  open: boolean
): void {
  if (open) {
    target.setAttribute("data-wb-floating-open", "true");
    target.setAttribute("data-wb-tooltip-pinned", "true");
  } else {
    target.removeAttribute("data-wb-floating-open");
    target.removeAttribute("data-wb-tooltip-pinned");
  }
  if (inst.kind === "card") {
    target.setAttribute("aria-expanded", open ? "true" : "false");
  }
}

function focusOpenedInstance(inst: FloatingInstance): void {
  if (inst.kind !== "card") return;
  const items = modalFocusables(inst.el);
  const first = items[0] || inst.el;
  if (typeof first.focus !== "function") return;
  try {
    first.focus({ preventScroll: true });
  } catch (_error) {
    first.focus();
  }
}

function restoreTriggerFocus(inst: FloatingInstance): void {
  if (inst.kind !== "card" || !inst.anchor) return;
  const active = document.activeElement;
  const shouldRestore =
    !!active && (inst.el.contains(active) || active === document.body);
  if (!shouldRestore) return;
  const target = inst.anchor as HTMLElement;
  if (typeof target.focus !== "function" || !document.body.contains(target)) {
    return;
  }
  try {
    target.focus({ preventScroll: true });
  } catch (_error) {
    target.focus();
  }
}

function createInteractiveInstance(
  target: Element,
  content: string,
  animate: boolean,
  kind: FloatingKind,
  options: FloatingLayoutOptions
): FloatingInstance {
  if (hoverInstance) animateOut(hoverInstance, true);
  const parent =
    openInstances.find(function (inst) {
      return inst.visible && inst.el.contains(target);
    }) || null;
  const inst = createInstance(kind, true, parent, options);
  openInstances.push(inst);
  const el = inst.el;
  const body =
    kind === "card"
      ? '<div class="wb-card-content">' + content + "</div>"
      : content;
  el.innerHTML = body + closeButtonHtml();
  el.style.pointerEvents = "";
  el.style.opacity = "0";
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  layoutInstance(inst, target);
  inst.anchor = target;
  setTriggerState(target, inst, true);
  if (animate) {
    animateIn(inst);
  } else {
    el.style.transform = idleTransform();
    el.style.opacity = "1";
    inst.visible = true;
  }
  bindOpenListeners();
  focusOpenedInstance(inst);
  return inst;
}

function collectDescendants(
  inst: FloatingInstance,
  result: FloatingInstance[]
): void {
  openInstances.forEach(function (item) {
    if (item.parent === inst) {
      result.push(item);
      collectDescendants(item, result);
    }
  });
}

function closeInteractiveInstance(
  inst: FloatingInstance,
  cascade: boolean,
  restoreFocus = true
): void {
  const targets = [inst];
  if (cascade) collectDescendants(inst, targets);
  targets.forEach(function (item, index) {
    const position = openInstances.indexOf(item);
    if (position < 0) return;
    openInstances.splice(position, 1);
    if (item.anchor) {
      setTriggerState(item.anchor, item, false);
      if (restoreFocus && index === 0) restoreTriggerFocus(item);
    }
    item.anchor = null;
    animateOut(item);
  });
  if (!openInstances.length) unbindOpenListeners();
}

function closeAllOpen(): void {
  const items = openInstances.slice();
  openInstances = [];
  items.forEach(function (item) {
    if (item.anchor) {
      setTriggerState(item.anchor, item, false);
    }
    item.anchor = null;
    animateOut(item);
  });
  unbindOpenListeners();
}

function onPointerDown(event: PointerEvent): void {
  if (!openInstances.length) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const layer = target.closest("[data-wb-layer]");
  if (layer && layer.getAttribute("data-wb-layer") !== "tooltip") return;
  const top = openInstances[openInstances.length - 1];
  if (top.el.contains(target)) return;
  if (top.anchor && top.anchor.contains(target)) return;
  for (const inst of openInstances) {
    if (inst.anchor && inst.anchor.contains(target)) return;
  }
  closeInteractiveInstance(top, true, false);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !openInstances.length) return;
  closeInteractiveInstance(openInstances[openInstances.length - 1], true, true);
}

function repositionOpen(): void {
  repositionRaf = 0;
  const instances = openInstances.slice();
  instances.forEach(function (inst) {
    if (!inst.visible) return;
    if (!inst.anchor || !document.body.contains(inst.anchor)) {
      closeInteractiveInstance(inst, true, false);
      return;
    }
    if (inst.anim) {
      inst.anim.cancel();
      inst.anim = null;
    }
    const el = inst.el;
    el.style.opacity = "1";
    layoutInstance(inst, inst.anchor);
    el.style.transform = idleTransform();
  });
}

function scheduleReposition(): void {
  if (repositionRaf) return;
  repositionRaf = requestAnimationFrame(repositionOpen);
}

function bindOpenListeners(): void {
  if (openListenersBound) return;
  openListenersBound = true;
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("resize", scheduleReposition);
  window.addEventListener("scroll", scheduleReposition, true);
}

function unbindOpenListeners(): void {
  if (!openListenersBound) return;
  openListenersBound = false;
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("resize", scheduleReposition);
  window.removeEventListener("scroll", scheduleReposition, true);
  if (repositionRaf) {
    cancelAnimationFrame(repositionRaf);
    repositionRaf = 0;
  }
}

function isHoverVisibleFor(target: Element): boolean {
  return !!(
    hoverInstance &&
    hoverInstance.visible &&
    hoverInstance.anchor === target
  );
}

function isInteractiveVisibleFor(target: Element): boolean {
  return openInstances.some(function (inst) {
    return inst.visible && inst.anchor === target;
  });
}

function hideHoverFor(target: Element): void {
  if (isHoverVisibleFor(target)) animateOut(hoverInstance!);
}

function closeForTarget(target: Element): void {
  const existing = openInstances.find(function (inst) {
    return inst.visible && inst.anchor === target;
  });
  if (existing) closeInteractiveInstance(existing, true, true);
}

function hasOpenAnchor(target: Element): boolean {
  return openInstances.some(function (inst) {
    return (
      inst.visible &&
      inst.anchor &&
      (target === inst.anchor || inst.anchor.contains(target))
    );
  });
}

function openInteractive(
  target: Element,
  content: string,
  kind: FloatingKind = "tooltip",
  options: FloatingLayoutOptions = {}
): void {
  if (!content || isInteractiveVisibleFor(target)) return;
  createInteractiveInstance(
    target,
    content,
    !isHoverVisibleFor(target),
    kind,
    options
  );
}

function toggleInteractive(
  target: Element,
  content: string,
  kind: FloatingKind = "tooltip",
  options: FloatingLayoutOptions = {}
): void {
  if (!content) return;
  if (isInteractiveVisibleFor(target)) {
    if (hoverInstance) animateOut(hoverInstance, true);
    closeForTarget(target);
    return;
  }
  createInteractiveInstance(
    target,
    content,
    !isHoverVisibleFor(target),
    kind,
    options
  );
}

export function showHoverFloating(target: Element, content: string): void {
  if (!content || hasOpenAnchor(target)) return;
  showHoverInstance(target, content);
}

export function hideHoverFloating(): void {
  if (hoverInstance) animateOut(hoverInstance);
}

export function togglePinnedFloating(target: Element, content: string): void {
  toggleInteractive(target, content);
}

export function closeFloating(): void {
  if (hoverInstance) animateOut(hoverInstance, true);
  closeAllOpen();
}

export function isFloatingPinned(): boolean {
  return openInstances.some(function (inst) {
    return inst.visible;
  });
}

export interface FloatingCardOptions {
  /** 卡片内容 HTML 或返回 HTML 的函数，内容直接放入 Card 表面 */
  content: string | (() => string);
  /** 点击时阻止默认行为，默认 true */
  preventDefault?: boolean;
  /** 相对触发器的打开方向，默认 auto：优先下方，空间不足时翻转 */
  placement?: FloatingPlacement;
  /** 卡片与触发器的对齐方式，默认 start */
  align?: FloatingAlign;
  /** 卡片宽度，数字按 px 处理；默认由内容决定 */
  width?: number | string;
  /** 卡片无障碍标签，默认读取触发器 aria-label 或文本 */
  ariaLabel?: string;
}

export interface FloatingCardHandle {
  trigger: HTMLElement;
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: () => boolean;
  isPinned: () => boolean;
  setContent: (content: string | (() => string)) => void;
  destroy: () => void;
}

function triggerLabel(trigger: HTMLElement): string {
  const aria = trigger.getAttribute("aria-label");
  if (aria && aria.trim()) return aria.trim();
  const text = (trigger.textContent || "").replace(/\s+/g, " ").trim();
  return text || t("common.info");
}

function restoreAttribute(
  el: HTMLElement,
  name: string,
  value: string | null
): void {
  if (value === null) el.removeAttribute(name);
  else el.setAttribute(name, value);
}

// 将任意元素绑定为点击打开的浮层 Card；悬浮展示仍然使用 Tooltip
export function bindFloatingCard(
  trigger: HTMLElement,
  options: FloatingCardOptions
): FloatingCardHandle {
  const preventDefault = options.preventDefault !== false;
  const cardId = nextFloatingId("wb-floating-card");
  const previousAttrs = {
    haspopup: trigger.getAttribute("aria-haspopup"),
    expanded: trigger.getAttribute("aria-expanded"),
    controls: trigger.getAttribute("aria-controls")
  };
  let content = options.content;

  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", cardId);

  function text(): string {
    const value = typeof content === "function" ? content() : content;
    return value == null ? "" : String(value);
  }

  function layoutOptions(): FloatingLayoutOptions {
    return {
      id: cardId,
      ariaLabel: options.ariaLabel || triggerLabel(trigger),
      placement: options.placement,
      align: options.align,
      width: options.width
    };
  }

  function open(): void {
    openInteractive(trigger, text(), "card", layoutOptions());
  }

  function close(): void {
    closeForTarget(trigger);
  }

  function toggle(): void {
    toggleInteractive(trigger, text(), "card", layoutOptions());
  }

  const onClick = (event: MouseEvent): void => {
    if (preventDefault) event.preventDefault();
    toggleInteractive(trigger, text(), "card", layoutOptions());
  };
  trigger.addEventListener("click", onClick);

  return {
    trigger: trigger,
    open: open,
    close: close,
    toggle: toggle,
    isOpen: function () {
      return isInteractiveVisibleFor(trigger);
    },
    isPinned: function () {
      return isInteractiveVisibleFor(trigger);
    },
    setContent: function (next) {
      content = next;
    },
    destroy: function () {
      trigger.removeEventListener("click", onClick);
      close();
      restoreAttribute(trigger, "aria-haspopup", previousAttrs.haspopup);
      restoreAttribute(trigger, "aria-expanded", previousAttrs.expanded);
      restoreAttribute(trigger, "aria-controls", previousAttrs.controls);
    }
  };
}
