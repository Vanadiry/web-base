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

// tooltip 里的链接仅作普通展示，不提供点击或悬浮效果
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
}

let hoverTooltip: TooltipInstance | null = null;
let pinnedTooltip: TooltipInstance | null = null;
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

function clearPinnedAnchor(inst: TooltipInstance): void {
  if (inst.anchor) {
    inst.anchor.removeAttribute("data-wb-tooltip-pinned");
  }
  inst.anchor = null;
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

function createTooltipInstance(pinned: boolean): TooltipInstance {
  const el = document.createElement("div");
  el.className =
    "wb-tooltip fixed bg-surface-raised text-xs text-sub rounded-control px-3 py-2 shadow-overlay" +
    (pinned ? " wb-tooltip-pinned" : " pointer-events-none");
  el.setAttribute("role", "tooltip");
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  if (pinned) {
    el.addEventListener("click", function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest("[data-wb-tooltip-close]")) {
        event.preventDefault();
        event.stopPropagation();
        hidePinnedTooltip();
      }
    });
  }
  document.body.appendChild(el);
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  return {
    el: el,
    pinned: pinned,
    visible: false,
    anchor: null,
    baseTransform: "",
    enterY: "4px",
    anim: null
  };
}

function getHoverInstance(): TooltipInstance {
  if (!hoverTooltip || !document.body.contains(hoverTooltip.el)) {
    hoverTooltip = createTooltipInstance(false);
  }
  return hoverTooltip;
}

function getPinnedInstance(): TooltipInstance {
  if (!pinnedTooltip || !document.body.contains(pinnedTooltip.el)) {
    pinnedTooltip = createTooltipInstance(true);
  }
  return pinnedTooltip;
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
  if (naturalW > maxW) {
    tip.style.maxWidth = maxW + "px";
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
      if (!inst.visible) el.style.display = "none";
    }
  };
  // 页面不可见时动画可能暂停，兜底隐藏元素
  window.setTimeout(function () {
    if (!inst.visible) el.style.display = "none";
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
  const inst = getPinnedInstance();
  const el = inst.el;
  if (inst.anim) {
    inst.anim.cancel();
    inst.anim = null;
  }
  if (hoverTooltip) animateOut(hoverTooltip, true);
  if (inst.anchor && inst.anchor !== target) {
    clearPinnedAnchor(inst);
  }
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

function hidePinnedTooltip(): void {
  if (!pinnedTooltip) return;
  unbindPinnedListeners();
  clearPinnedAnchor(pinnedTooltip);
  animateOut(pinnedTooltip);
}

function onPinnedPointerDown(event: PointerEvent): void {
  const inst = pinnedTooltip;
  if (!inst || !inst.visible) return;
  const target = event.target instanceof Node ? event.target : null;
  if (target && inst.el.contains(target)) return;
  if (target && inst.anchor && inst.anchor.contains(target)) return;
  hidePinnedTooltip();
}

function onPinnedKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") hidePinnedTooltip();
}

function repositionPinnedTooltip(): void {
  pinnedRepositionRaf = 0;
  const inst = pinnedTooltip;
  if (!inst || !inst.visible || !inst.anchor) return;
  if (!document.body.contains(inst.anchor)) {
    hidePinnedTooltip();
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
}

function schedulePinnedReposition(): void {
  if (pinnedRepositionRaf) return;
  pinnedRepositionRaf = requestAnimationFrame(repositionPinnedTooltip);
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

export function showTooltip(event: Event | null, html?: string): void {
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  if (
    pinnedTooltip &&
    pinnedTooltip.visible &&
    pinnedTooltip.anchor &&
    (resolved.target === pinnedTooltip.anchor ||
      pinnedTooltip.anchor.contains(resolved.target))
  ) {
    return;
  }
  showHoverTooltip(resolved.target, resolved.content);
}

export function pinTooltip(event: Event | null, html?: string): void {
  if (!getConfig().tooltip.pinnable) return;
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  const inst = getPinnedInstance();
  if (inst.visible && inst.anchor === resolved.target) {
    closeTooltip();
    return;
  }
  const hoverVisible =
    !!hoverTooltip &&
    hoverTooltip.visible &&
    hoverTooltip.anchor === resolved.target;
  showPinnedTooltip(resolved.target, resolved.content, !hoverVisible);
}

export function isTooltipPinned(): boolean {
  return !!(pinnedTooltip && pinnedTooltip.visible);
}

export function hideTooltip(): void {
  if (hoverTooltip) animateOut(hoverTooltip);
}

export function closeTooltip(): void {
  if (hoverTooltip) animateOut(hoverTooltip, true);
  hidePinnedTooltip();
}
