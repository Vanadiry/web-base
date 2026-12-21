import { getConfig } from "./config";
import { t } from "./i18n";
import { iconSrc } from "./icons";
import { markLayer } from "./layers";
import { escapeAttr, motionEasing, prefersReducedMotion } from "./utils";

interface FloatingInstance {
  el: HTMLDivElement;
  interactive: boolean;
  visible: boolean;
  anchor: Element | null;
  baseTransform: string;
  enterY: string;
  anim: Animation | null;
  parent: FloatingInstance | null;
}

let hoverInstance: FloatingInstance | null = null;
let pinnedInstances: FloatingInstance[] = [];
let pinnedListenersBound = false;
let repositionRaf = 0;

const ENTER_DURATION = 200;
const EXIT_DURATION = 120;

function idleTransform(inst: FloatingInstance): string {
  return inst.baseTransform + " translateY(0px) scale(1)";
}

function hiddenTransform(inst: FloatingInstance): string {
  return inst.baseTransform + " translateY(" + inst.enterY + ") scale(0.98)";
}

function closeButtonHtml(): string {
  const label = t("common.close");
  return (
    '<button type="button" class="wb-tooltip-close" data-wb-tooltip-close aria-label="' +
    escapeAttr(label) +
    '" title="' +
    escapeAttr(label) +
    '"><img src="' +
    escapeAttr(iconSrc("close", "svg/close.svg")) +
    '" alt="" draggable="false"></button>'
  );
}

function createInstance(
  interactive: boolean,
  parent: FloatingInstance | null = null
): FloatingInstance {
  const el = document.createElement("div");
  el.className =
    "wb-tooltip fixed bg-surface-raised text-xs text-sub rounded-control px-3 py-2 shadow-overlay" +
    (interactive ? " wb-tooltip-pinned" : " pointer-events-none");
  el.setAttribute("role", "tooltip");
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  const inst: FloatingInstance = {
    el: el,
    interactive: interactive,
    visible: false,
    anchor: null,
    baseTransform: "",
    enterY: "4px",
    anim: null,
    parent: parent
  };
  if (interactive) {
    el.addEventListener("click", function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest("[data-wb-tooltip-close]")) {
        event.preventDefault();
        event.stopPropagation();
        closePinnedInstance(inst, true);
      }
    });
  }
  document.body.appendChild(el);
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  return inst;
}

function getHoverInstance(): FloatingInstance {
  if (!hoverInstance || !document.body.contains(hoverInstance.el)) {
    hoverInstance = createInstance(false);
  }
  return hoverInstance;
}

function layoutInstance(inst: FloatingInstance, anchor: Element): void {
  const tip = inst.el;
  const maxW = window.innerWidth - 32;
  const rect = anchor.getBoundingClientRect();

  tip.style.display = "block";
  tip.style.visibility = "hidden";
  tip.style.whiteSpace = "nowrap";
  tip.style.maxWidth = "";
  tip.style.wordBreak = "";
  tip.style.overflowWrap = "";
  tip.style.left = "0px";
  tip.style.top = "0px";
  tip.style.transform = "";
  tip.style.right = "";

  const naturalW = tip.getBoundingClientRect().width;
  if (inst.interactive || naturalW > maxW) {
    if (naturalW > maxW) tip.style.maxWidth = maxW + "px";
    tip.style.whiteSpace = "normal";
    tip.style.overflowWrap = "break-word";
  }

  const left = rect.left + rect.width / 2;
  let above = true;
  let baseTransform = "translate(-50%, -100%)";
  tip.style.left = left + "px";
  tip.style.top = rect.top - 8 + "px";
  tip.style.transform = baseTransform;
  tip.style.visibility = "";

  let tipRect = tip.getBoundingClientRect();
  if (tipRect.top < 16) {
    tip.style.top = rect.bottom + 8 + "px";
    baseTransform = "translate(-50%, 0)";
    tip.style.transform = baseTransform;
    above = false;
    tipRect = tip.getBoundingClientRect();
  }
  if (tipRect.right > window.innerWidth - 16) {
    tip.style.left = "auto";
    tip.style.right = "16px";
    baseTransform = above ? "translate(0, -100%)" : "translate(0, 0)";
    tip.style.transform = baseTransform;
  }
  if (tipRect.left < 16) {
    tip.style.left = "16px";
    baseTransform = above ? "translate(0, -100%)" : "translate(0, 0)";
    tip.style.transform = baseTransform;
  }

  inst.baseTransform = baseTransform;
  inst.enterY = above ? "4px" : "-4px";
  tip.style.setProperty("--wb-tooltip-enter-y", inst.enterY);
}

function animateIn(inst: FloatingInstance): void {
  const el = inst.el;
  const idle = idleTransform(inst);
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
  const idle = idleTransform(inst);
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

function createPinnedInstance(
  target: Element,
  content: string,
  animate: boolean
): FloatingInstance {
  if (hoverInstance) animateOut(hoverInstance, true);
  const parent =
    pinnedInstances.find(function (inst) {
      return inst.visible && inst.el.contains(target);
    }) || null;
  const inst = createInstance(true, parent);
  pinnedInstances.push(inst);
  const el = inst.el;
  el.innerHTML = content + closeButtonHtml();
  el.style.pointerEvents = "";
  el.style.opacity = "0";
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  layoutInstance(inst, target);
  inst.anchor = target;
  target.setAttribute("data-wb-tooltip-pinned", "true");
  if (animate) {
    animateIn(inst);
  } else {
    el.style.transform = idleTransform(inst);
    el.style.opacity = "1";
    inst.visible = true;
  }
  bindPinnedListeners();
  return inst;
}

function collectDescendants(
  inst: FloatingInstance,
  result: FloatingInstance[]
): void {
  pinnedInstances.forEach(function (item) {
    if (item.parent === inst) {
      result.push(item);
      collectDescendants(item, result);
    }
  });
}

function closePinnedInstance(inst: FloatingInstance, cascade: boolean): void {
  const targets = [inst];
  if (cascade) collectDescendants(inst, targets);
  targets.forEach(function (item) {
    const index = pinnedInstances.indexOf(item);
    if (index < 0) return;
    pinnedInstances.splice(index, 1);
    if (item.anchor) {
      item.anchor.removeAttribute("data-wb-tooltip-pinned");
    }
    item.anchor = null;
    animateOut(item);
  });
  if (!pinnedInstances.length) unbindPinnedListeners();
}

function closeAllPinned(): void {
  const items = pinnedInstances.slice();
  pinnedInstances = [];
  items.forEach(function (item) {
    if (item.anchor) {
      item.anchor.removeAttribute("data-wb-tooltip-pinned");
    }
    item.anchor = null;
    animateOut(item);
  });
  unbindPinnedListeners();
}

function onPointerDown(event: PointerEvent): void {
  if (!pinnedInstances.length) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const layer = target.closest("[data-wb-layer]");
  if (layer && layer.getAttribute("data-wb-layer") !== "tooltip") return;
  const top = pinnedInstances[pinnedInstances.length - 1];
  if (top.el.contains(target)) return;
  if (top.anchor && top.anchor.contains(target)) return;
  for (const inst of pinnedInstances) {
    if (inst.anchor && inst.anchor.contains(target)) return;
  }
  closePinnedInstance(top, true);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !pinnedInstances.length) return;
  closePinnedInstance(pinnedInstances[pinnedInstances.length - 1], true);
}

function repositionPinned(): void {
  repositionRaf = 0;
  const instances = pinnedInstances.slice();
  instances.forEach(function (inst) {
    if (!inst.visible) return;
    if (!inst.anchor || !document.body.contains(inst.anchor)) {
      closePinnedInstance(inst, true);
      return;
    }
    if (inst.anim) {
      inst.anim.cancel();
      inst.anim = null;
    }
    const el = inst.el;
    el.style.opacity = "1";
    layoutInstance(inst, inst.anchor);
    el.style.transform = idleTransform(inst);
  });
}

function scheduleReposition(): void {
  if (repositionRaf) return;
  repositionRaf = requestAnimationFrame(repositionPinned);
}

function bindPinnedListeners(): void {
  if (pinnedListenersBound) return;
  pinnedListenersBound = true;
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("resize", scheduleReposition);
  window.addEventListener("scroll", scheduleReposition, true);
}

function unbindPinnedListeners(): void {
  if (!pinnedListenersBound) return;
  pinnedListenersBound = false;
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

function isPinnedVisibleFor(target: Element): boolean {
  return pinnedInstances.some(function (inst) {
    return inst.visible && inst.anchor === target;
  });
}

function hideHoverFor(target: Element): void {
  if (isHoverVisibleFor(target)) animateOut(hoverInstance!);
}

function closePinnedFor(target: Element): void {
  const existing = pinnedInstances.find(function (inst) {
    return inst.visible && inst.anchor === target;
  });
  if (existing) closePinnedInstance(existing, true);
}

function hasPinnedAnchor(target: Element): boolean {
  return pinnedInstances.some(function (inst) {
    return (
      inst.visible &&
      inst.anchor &&
      (target === inst.anchor || inst.anchor.contains(target))
    );
  });
}

function openPinned(target: Element, content: string): void {
  if (!content || isPinnedVisibleFor(target)) return;
  createPinnedInstance(target, content, !isHoverVisibleFor(target));
}

function togglePinned(target: Element, content: string): void {
  if (!content) return;
  if (isPinnedVisibleFor(target)) {
    if (hoverInstance) animateOut(hoverInstance, true);
    closePinnedFor(target);
    return;
  }
  createPinnedInstance(target, content, !isHoverVisibleFor(target));
}

export function showHoverFloating(target: Element, content: string): void {
  if (!content || hasPinnedAnchor(target)) return;
  showHoverInstance(target, content);
}

export function hideHoverFloating(): void {
  if (hoverInstance) animateOut(hoverInstance);
}

export function togglePinnedFloating(target: Element, content: string): void {
  togglePinned(target, content);
}

export function closeFloating(): void {
  if (hoverInstance) animateOut(hoverInstance, true);
  closeAllPinned();
}

export function isFloatingPinned(): boolean {
  return pinnedInstances.some(function (inst) {
    return inst.visible;
  });
}

export type FloatingCardMode = "hover" | "hover-pin" | "click" | "manual";

export interface FloatingCardOptions {
  /** 卡片内容 HTML 或返回 HTML 的函数 */
  content: string | (() => string);
  /** hover 悬浮只读，hover-pin 悬浮预览加点击固定，click 点击固定，manual 手动控制 */
  mode?: FloatingCardMode;
  /** click 和 hover-pin 模式下点击时阻止默认行为，默认 true */
  preventDefault?: boolean;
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

// 将任意元素的浮层行为绑定为 Card，底层统一使用悬浮与固定实例
export function bindFloatingCard(
  trigger: HTMLElement,
  options: FloatingCardOptions
): FloatingCardHandle {
  const mode = options.mode || "hover";
  const preventDefault = options.preventDefault !== false;
  let content = options.content;

  function text(): string {
    const value = typeof content === "function" ? content() : content;
    return value == null ? "" : String(value);
  }

  function open(): void {
    const html = text();
    if (!html) return;
    if (mode === "hover") showHoverFloating(trigger, html);
    else openPinned(trigger, html);
  }

  function close(): void {
    hideHoverFor(trigger);
    closePinnedFor(trigger);
  }

  function toggle(): void {
    const html = text();
    if (!html) return;
    if (mode === "hover") {
      if (isHoverVisibleFor(trigger)) hideHoverFor(trigger);
      else showHoverFloating(trigger, html);
    } else {
      togglePinned(trigger, html);
    }
  }

  const onEnter = (): void => {
    if (mode === "hover" || mode === "hover-pin") {
      showHoverFloating(trigger, text());
    }
  };
  const onLeave = (): void => {
    if (mode === "hover" || mode === "hover-pin") hideHoverFor(trigger);
  };
  const onFocus = (): void => {
    if (mode === "hover" || mode === "hover-pin") {
      showHoverFloating(trigger, text());
    }
  };
  const onBlur = (): void => {
    if (mode === "hover" || mode === "hover-pin") hideHoverFor(trigger);
  };
  const onClick = (event: MouseEvent): void => {
    if (mode !== "click" && mode !== "hover-pin") return;
    if (preventDefault) event.preventDefault();
    togglePinned(trigger, text());
  };

  if (mode === "hover" || mode === "hover-pin") {
    trigger.addEventListener("mouseenter", onEnter);
    trigger.addEventListener("mouseleave", onLeave);
    trigger.addEventListener("focus", onFocus);
    trigger.addEventListener("blur", onBlur);
  }
  if (mode === "click" || mode === "hover-pin") {
    trigger.addEventListener("click", onClick);
  }

  return {
    trigger: trigger,
    open: open,
    close: close,
    toggle: toggle,
    isOpen: function () {
      return isHoverVisibleFor(trigger) || isPinnedVisibleFor(trigger);
    },
    isPinned: function () {
      return isPinnedVisibleFor(trigger);
    },
    setContent: function (next) {
      content = next;
    },
    destroy: function () {
      trigger.removeEventListener("mouseenter", onEnter);
      trigger.removeEventListener("mouseleave", onLeave);
      trigger.removeEventListener("focus", onFocus);
      trigger.removeEventListener("blur", onBlur);
      trigger.removeEventListener("click", onClick);
      close();
    }
  };
}
