import { getConfig } from "./config";
import { highlightLink, type LinkHighlightOptions } from "./links";
import { markLayer } from "./layers";
import { escapeAttr, escapeHtml } from "./utils";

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

let tooltipEl: HTMLDivElement | null = null;

function ensureTooltip(): HTMLDivElement {
  if (tooltipEl && document.body.contains(tooltipEl)) return tooltipEl;
  const el = document.createElement("div");
  el.className =
    "wb-tooltip fixed bg-surface-raised text-xs text-sub rounded-control px-3 py-2 shadow-overlay pointer-events-none transition-opacity duration-150";
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  document.body.appendChild(el);
  markLayer(el, "tooltip", getConfig().zIndex.tooltip);
  tooltipEl = el;
  return el;
}

function positionTooltip(anchor: Element): void {
  const tip = ensureTooltip();
  const maxW = window.innerWidth - 32;
  const rect = anchor.getBoundingClientRect();

  // 先隐藏，测量自然宽度后再决定是否换行
  tip.style.opacity = "0";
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
  tip.style.left = left + "px";
  tip.style.top = rect.top - 8 + "px";
  tip.style.transform = "translate(-50%, -100%)";
  tip.style.visibility = "";

  let tipRect = tip.getBoundingClientRect();
  if (tipRect.top < 16) {
    tip.style.top = rect.bottom + 8 + "px";
    tip.style.transform = "translate(-50%, 0)";
    above = false;
    tipRect = tip.getBoundingClientRect();
  }
  if (tipRect.right > window.innerWidth - 16) {
    tip.style.left = "auto";
    tip.style.right = "16px";
    tip.style.transform = above ? "translate(0, -100%)" : "translate(0, 0)";
  }
  if (tipRect.left < 16) {
    tip.style.left = "16px";
    tip.style.transform = above ? "translate(0, -100%)" : "translate(0, 0)";
  }

  tip.style.opacity = "1";
}

export function showTooltip(event: Event | null, html?: string): void {
  const target = event && event.target instanceof Element ? event.target : null;
  let content = html;
  if (!content && target) {
    const el = target.closest("[data-tip]");
    if (el) content = el.getAttribute("data-tip") || "";
  }
  if (!content || !target) return;
  const tip = ensureTooltip();
  tip.innerHTML = content;
  markLayer(tip, "tooltip", getConfig().zIndex.tooltip);
  positionTooltip(target);
}

export function hideTooltip(): void {
  if (tooltipEl) tooltipEl.style.opacity = "0";
}
