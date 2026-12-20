import { getConfig } from "./config";

let tooltipEl: HTMLDivElement | null = null;

function ensureTooltip(): HTMLDivElement {
  if (tooltipEl && document.body.contains(tooltipEl)) return tooltipEl;
  const el = document.createElement("div");
  el.className =
    "fixed bg-surface-raised border border-bord-strong text-xs text-sub rounded-control px-3 py-2 shadow-overlay pointer-events-none transition-opacity duration-150";
  el.style.display = "none";
  el.style.opacity = "0";
  el.style.lineHeight = "1.4";
  el.style.zIndex = String(getConfig().zIndex.tooltip);
  document.body.appendChild(el);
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
  ensureTooltip().innerHTML = content;
  positionTooltip(target);
}

export function hideTooltip(): void {
  if (tooltipEl) tooltipEl.style.opacity = "0";
}
