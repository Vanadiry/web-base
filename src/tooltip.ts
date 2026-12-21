import { getConfig } from "./config";
import {
  closeFloating,
  hideHoverFloating,
  isFloatingPinned,
  showHoverFloating,
  togglePinnedFloating
} from "./floating";
import { highlightLink, type LinkHighlightOptions } from "./links";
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

export function showTooltip(event: Event | null, html?: string): void {
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  showHoverFloating(resolved.target, resolved.content);
}

export function pinTooltip(event: Event | null, html?: string): void {
  if (!getConfig().tooltip.pinnable) return;
  const resolved = resolveTarget(event, html);
  if (!resolved) return;
  togglePinnedFloating(resolved.target, resolved.content);
}

export function isTooltipPinned(): boolean {
  return isFloatingPinned();
}

export function hideTooltip(): void {
  hideHoverFloating();
}

export function closeTooltip(): void {
  closeFloating();
}
