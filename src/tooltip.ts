import { getConfig } from "./config";
import { t } from "./i18n";
import { iconSrc } from "./icons";
import { highlightLink, type LinkHighlightOptions } from "./links";
import { markLayer } from "./layers";
import {
  escapeAttr,
  escapeHtml,
  motionEasing,
  prefersReducedMotion
} from "./utils";

export interface TooltipHeaderOptions {
  title?: string;
  subtitle?: string;
}

export function tooltipTitle(text: string): string {
  return text
    ? '<div class="wb-tooltip-title">' + escapeHtml(text) + "</div>"
    : "";
}

export function tooltipSubtitle(text: string): string {
  return text
    ? '<div class="wb-tooltip-subtitle">' + escapeHtml(text) + "</div>"
    : "";
}

export function tooltipHeader(options: TooltipHeaderOptions = {}): string {
  const content =
    tooltipTitle(options.title || "") + tooltipSubtitle(options.subtitle || "");
  return content ? '<div class="wb-tooltip-header">' + content + "</div>" : "";
}

export function tooltipBody(content: string): string {
  return '<div class="wb-tooltip-body select-text">' + content + "</div>";
}

export function tooltipDivider(): string {
  return '<div class="wb-tooltip-divider" role="separator"></div>';
}

// tooltip 里的链接默认只作普通展示，固定模式恢复交互
export function tooltipLinkRow(
  url: string,
  label?: string,
  options: LinkHighlightOptions = {}
): string {
  return (
    '<div class="wb-tooltip-link-row">' +
    '<span class="wb-tooltip-link select-text" title="' +
    escapeAttr(url) +
    '">' +
    highlightLink(label || url, options) +
    "</span>" +
    "</div>"
  );
}

interface TooltipInstance {
  el: HTMLDivElement;
  pinned: boolean;
  visible: boolean;
  anchor: Element | null;
  baseTransform: string;
  enterY: string;
  anim: Animation | null;
  parent: TooltipInstance | null;
}

let hoverTooltip: TooltipInstance | null = null;
let pinnedTooltips: TooltipInstance[] = [];
let pinnedListenersBound = false;
let pinnedRepositionRaf = 0;

const TOOLTIP_ENTER_DURATION = 200;
const TOOLTIP_EXIT_DURATION = 120;

function idleTransform(inst: TooltipInstance): string {
  return inst.baseTransform + " translateY(0px) scale(1)";
}

function hiddenTransform(inst: TooltipInstance): string {
  return inst.baseTransform + " translateY(" + inst.enterY + ") scale(0.98)";
}

function pinnedCloseButton(): string {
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

function createTooltipInstance(
  pinned: boolean,
  parent: TooltipInstance | null = null
): TooltipInstance {
  const el = document.createElement("div");
  el.className =
    "wb-tooltip fixed bg-surface-raised text-xs text-sub rounded-control px-3 py-2 shadow-overlay" +
    (pinned ? " wb-tooltip-pinned" : " pointer-events-none");
  el.setAttribute("role", "tooltip");
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  const inst: TooltipInstance = {
    el: el,
    pinned: pinned,
    visible: false,
    anchor: null,
    baseTransform: "",
    enterY: "4px",
    anim: null,
    parent: parent
  };
  if (pinned) {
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

function getHoverInstance(): TooltipInstance {
  if (!hoverTooltip || !document.body.contains(hoverTooltip.el)) {
    hoverTooltip = createTooltipInstance(false);
  }
  return hoverTooltip;
}

function resolveTarget(
  event: Event | null,
  html?: string
): { target: Element; content: string } | null {
  const target = event && event.target instanceof Element ? event.target : null;
  let content = html;
  if (!content && target) {
    const el = target.closest("[data-tip]");
    if (el) content = el.getAttribute("data-tip") || "";
  }
  if (!content || !target) return null;
  return { target: target, content: content };
}

function layoutTooltip(inst: TooltipInstance, anchor: Element): void {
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
  if (inst.pinned || naturalW > maxW) {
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

function animateIn(inst: TooltipInstance): void {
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
    { duration: TOOLTIP_ENTER_DURATION, easing: motionEasing("enter") }
  );
  inst.anim = anim;
  anim.onfinish = function () {
    if (inst.anim === anim) inst.anim = null;
  };
}

function finishHidden(inst: TooltipInstance): void {
  if (inst.visible) return;
  inst.el.style.display = "none";
  if (inst.pinned) inst.el.remove();
}

function animateOut(inst: TooltipInstance, immediate = false): void {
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
  if (inst.pinned) el.style.pointerEvents = "none";
  if (immediate || prefersReducedMotion() || typeof el.animate !== "function") {
    el.style.display = "none";
    if (inst.pinned) el.remove();
    return;
  }
  const anim = el.animate(
    [
      { opacity: 1, transform: idle },
      { opacity: 0, transform: hidden }
    ],
    { duration: TOOLTIP_EXIT_DURATION, easing: motionEasing("exit") }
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
  }, TOOLTIP_EXIT_DURATION + 40);
}

function showHoverTooltip(target: Element, content: string): void {
  const inst = getHoverInstance();
  const el = inst.el;
  if (inst.anim) {
    inst.anim.cancel();
    inst.anim = null;
  }
  el.innerHTML = content;
  el.style.opacity = "0";
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  layoutTooltip(inst, target);
  inst.anchor = target;
  animateIn(inst);
}

function showPinnedTooltip(
  target: Element,
  content: string,
  animate: boolean
): void {
  if (hoverTooltip) animateOut(hoverTooltip, true);
  const parent =
    pinnedTooltips.find(function (inst) {
      return inst.visible && inst.el.contains(target);
    }) || null;
  const inst = createTooltipInstance(true, parent);
  pinnedTooltips.push(inst);
  const el = inst.el;
  el.innerHTML = content + pinnedCloseButton();
  el.style.pointerEvents = "";
  el.style.opacity = "0";
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  layoutTooltip(inst, target);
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
}

function collectDescendants(
  inst: TooltipInstance,
  result: TooltipInstance[]
): void {
  pinnedTooltips.forEach(function (item) {
    if (item.parent === inst) {
      result.push(item);
      collectDescendants(item, result);
    }
  });
}

function closePinnedInstance(inst: TooltipInstance, cascade: boolean): void {
  const targets = [inst];
  if (cascade) collectDescendants(inst, targets);
  targets.forEach(function (item) {
    const index = pinnedTooltips.indexOf(item);
    if (index < 0) return;
    pinnedTooltips.splice(index, 1);
    if (item.anchor) {
      item.anchor.removeAttribute("data-wb-tooltip-pinned");
    }
    item.anchor = null;
    animateOut(item);
  });
  if (!pinnedTooltips.length) unbindPinnedListeners();
}

function closeAllPinnedTooltips(): void {
  const items = pinnedTooltips.slice();
  pinnedTooltips = [];
  items.forEach(function (item) {
    if (item.anchor) {
      item.anchor.removeAttribute("data-wb-tooltip-pinned");
    }
    item.anchor = null;
    animateOut(item);
  });
  unbindPinnedListeners();
}

function onPinnedPointerDown(event: PointerEvent): void {
  if (!pinnedTooltips.length) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const layer = target.closest("[data-wb-layer]");
  if (layer && layer.getAttribute("data-wb-layer") !== "tooltip") return;
  const top = pinnedTooltips[pinnedTooltips.length - 1];
  if (top.el.contains(target)) return;
  if (top.anchor && top.anchor.contains(target)) return;
  for (const inst of pinnedTooltips) {
    if (inst.anchor && inst.anchor.contains(target)) return;
  }
  closePinnedInstance(top, true);
}

function onPinnedKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !pinnedTooltips.length) return;
  closePinnedInstance(pinnedTooltips[pinnedTooltips.length - 1], true);
}

function repositionPinnedTooltips(): void {
  pinnedRepositionRaf = 0;
  const instances = pinnedTooltips.slice();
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
    layoutTooltip(inst, inst.anchor);
    el.style.transform = idleTransform(inst);
  });
}

function schedulePinnedReposition(): void {
  if (pinnedRepositionRaf) return;
  pinnedRepositionRaf = requestAnimationFrame(repositionPinnedTooltips);
}

function bindPinnedListeners(): void {
  if (pinnedListenersBound) return;
  pinnedListenersBound = true;
  document.addEventListener("pointerdown", onPinnedPointerDown, true);
  document.addEventListener("keydown", onPinnedKeyDown, true);
  window.addEventListener("resize", schedulePinnedReposition);
  window.addEventListener("scroll", schedulePinnedReposition, true);
}

function unbindPinnedListeners(): void {
  if (!pinnedListenersBound) return;
  pinnedListenersBound = false;
  document.removeEventListener("pointerdown", onPinnedPointerDown, true);
  document.removeEventListener("keydown", onPinnedKeyDown, true);
  window.removeEventListener("resize", schedulePinnedReposition);
  window.removeEventListener("scroll", schedulePinnedReposition, true);
  if (pinnedRepositionRaf) {
    cancelAnimationFrame(pinnedRepositionRaf);
    pinnedRepositionRaf = 0;
  }
}

function isHoverVisibleFor(target: Element): boolean {
  return !!(
    hoverTooltip &&
    hoverTooltip.visible &&
    hoverTooltip.anchor === target
  );
}

function isPinnedVisibleFor(target: Element): boolean {
  return pinnedTooltips.some(function (inst) {
    return inst.visible && inst.anchor === target;
  });
}

function hideHoverFor(target: Element): void {
  if (isHoverVisibleFor(target)) animateOut(hoverTooltip!);
}

function closePinnedFor(target: Element): void {
  const existing = pinnedTooltips.find(function (inst) {
    return inst.visible && inst.anchor === target;
  });
  if (existing) closePinnedInstance(existing, true);
}

function showHoverAt(target: Element, content: string): void {
  if (!content) return;
  const onPinnedAnchor = pinnedTooltips.some(function (inst) {
    return (
      inst.visible &&
      inst.anchor &&
      (target === inst.anchor || inst.anchor.contains(target))
    );
  });
  if (onPinnedAnchor) return;
  showHoverTooltip(target, content);
}

function openPinnedAt(target: Element, content: string): void {
  if (!content || isPinnedVisibleFor(target)) return;
  showPinnedTooltip(target, content, !isHoverVisibleFor(target));
}

function togglePinnedAt(target: Element, content: string): void {
  if (!content) return;
  if (isPinnedVisibleFor(target)) {
    if (hoverTooltip) animateOut(hoverTooltip, true);
    closePinnedFor(target);
    return;
  }
  showPinnedTooltip(target, content, !isHoverVisibleFor(target));
}

export function showTooltip(event: Event | null, html?: string): void {
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  showHoverAt(resolved.target, resolved.content);
}

export function pinTooltip(event: Event | null, html?: string): void {
  if (!getConfig().tooltip.pinnable) return;
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  togglePinnedAt(resolved.target, resolved.content);
}

export function isTooltipPinned(): boolean {
  return pinnedTooltips.some(function (inst) {
    return inst.visible;
  });
}

export function hideTooltip(): void {
  if (hoverTooltip) animateOut(hoverTooltip);
}

export function closeTooltip(): void {
  if (hoverTooltip) animateOut(hoverTooltip, true);
  closeAllPinnedTooltips();
}

export type FloatingCardMode = "hover" | "hover-pin" | "click" | "manual";

export interface FloatingCardOptions {
  /** 卡片内容 HTML 或返回 HTML 的函数 */
  content: string | (() => string);
  /** 触发模式：hover 悬浮只读，hover-pin 悬浮预览加点击固定，click 点击固定，manual 手动控制 */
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

// 将任意元素的浮层行为绑定为 Card：支持悬浮、悬浮+固定、点击固定和手动控制
export function bindFloatingCard(
  trigger: HTMLElement,
  options: FloatingCardOptions
): FloatingCardHandle {
  const mode = options.mode || "hover";
  const preventDefault = options.preventDefault !== false;
  let content = options.content;

  function getContent(): string {
    const value = typeof content === "function" ? content() : content;
    return value == null ? "" : String(value);
  }

  const onEnter = function (): void {
    if (mode === "hover" || mode === "hover-pin") {
      showHoverAt(trigger, getContent());
    }
  };
  const onLeave = function (): void {
    if (mode === "hover" || mode === "hover-pin") hideHoverFor(trigger);
  };
  const onFocus = function (): void {
    if (mode === "hover" || mode === "hover-pin") {
      showHoverAt(trigger, getContent());
    }
  };
  const onBlur = function (): void {
    if (mode === "hover" || mode === "hover-pin") hideHoverFor(trigger);
  };
  const onClick = function (event: MouseEvent): void {
    if (mode !== "click" && mode !== "hover-pin") return;
    if (preventDefault) event.preventDefault();
    togglePinnedAt(trigger, getContent());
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

  function open(): void {
    const html = getContent();
    if (!html) return;
    if (mode === "hover") showHoverAt(trigger, html);
    else openPinnedAt(trigger, html);
  }

  function close(): void {
    hideHoverFor(trigger);
    closePinnedFor(trigger);
  }

  function toggle(): void {
    const html = getContent();
    if (!html) return;
    if (mode === "hover") {
      if (isHoverVisibleFor(trigger)) hideHoverFor(trigger);
      else showHoverAt(trigger, html);
      return;
    }
    togglePinnedAt(trigger, html);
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
