import { getConfig } from "./config";
import { t } from "./i18n";
import { closeModal, showModal } from "./modal";
import { copyToClipboard, escapeAttr, escapeHtml } from "./utils";

export interface ExternalUrlOptions {
  text?: string;
}

function closeIconSrc(): string {
  const cfg = getConfig();
  if (cfg.icons.close) return cfg.icons.close;
  return cfg.assetsBase.replace(/\/$/, "") + "/svg/close.svg";
}

export function copyButton(btn: HTMLElement, text?: string): void {
  const original = btn.textContent || "";
  const apply = function (label: string): void {
    btn.textContent = label;
    setTimeout(function () {
      btn.textContent = original;
    }, 1500);
  };
  copyToClipboard(text === undefined ? btn.dataset.url || "" : text).then(
    function () {
      apply(t("common.copied"));
    },
    function () {
      apply(t("common.copyFailed"));
    }
  );
}

export function highlightLinkHost(text: string): string {
  const value = String(text || "");
  try {
    new URL(value);
    const schemeEnd = value.indexOf("://");
    const hostStart = schemeEnd >= 0 ? schemeEnd + 3 : 0;
    let hostEnd = hostStart;
    while (hostEnd < value.length && "/?#".indexOf(value[hostEnd]) < 0) {
      hostEnd++;
    }
    if (hostEnd > hostStart) {
      return (
        escapeHtml(value.slice(0, hostStart)) +
        '<span class="text-primary font-semibold">' +
        escapeHtml(value.slice(hostStart, hostEnd)) +
        "</span>" +
        escapeHtml(value.slice(hostEnd))
      );
    }
  } catch (_) {}
  return escapeHtml(value);
}

export function externalUrlModal(
  url: string,
  opts: ExternalUrlOptions = {}
): HTMLDivElement {
  const urlAttr = escapeAttr(url);
  const modal = showModal(
    '<div class="flex flex-col">' +
      '<div class="flex items-center justify-between gap-4 pl-2 pb-2.5 mb-2.5 border-b border-bord-light shrink-0">' +
      '<div class="min-w-0">' +
      '<div id="external-url-title" class="text-base font-bold">' +
      escapeHtml(t("links.title")) +
      "</div>" +
      (opts.text
        ? '<div class="text-xs text-sub mt-0.5 leading-relaxed">' +
          opts.text +
          "</div>"
        : "") +
      "</div>" +
      '<button type="button" data-external-close aria-label="' +
      escapeAttr(t("common.close")) +
      '" class="modal-close"><img src="' +
      escapeAttr(closeIconSrc()) +
      '" alt="" draggable="false"></button>' +
      "</div>" +
      '<div class="flex items-center gap-2 min-w-0 rounded-control px-2 py-1.5 hover:bg-active transition-colors">' +
      '<span class="select-text text-[13px] text-text break-all min-w-0" title="' +
      urlAttr +
      '">' +
      highlightLinkHost(url) +
      "</span>" +
      "</div>" +
      '<div class="flex gap-2 mt-3">' +
      '<button type="button" data-url="' +
      urlAttr +
      '" data-autofocus data-external-copy class="flex-1 px-4 py-1.5 rounded-control border border-bord bg-transparent text-sub text-sm cursor-pointer hover:bg-active hover:text-text">' +
      escapeHtml(t("common.copy")) +
      "</button>" +
      '<button type="button" data-external-open class="flex-1 px-4 py-1.5 rounded-control bg-primary text-white text-sm font-semibold cursor-pointer border-0 hover:opacity-90">' +
      escapeHtml(t("common.open")) +
      "</button>" +
      "</div>" +
      "</div>"
  );
  modal.firstElementChild?.setAttribute(
    "aria-labelledby",
    "external-url-title"
  );
  const closeBtn = modal.querySelector<HTMLButtonElement>(
    "[data-external-close]"
  );
  if (closeBtn) {
    closeBtn.onclick = function () {
      closeModal(modal);
    };
  }
  const copyBtn = modal.querySelector<HTMLButtonElement>(
    "[data-external-copy]"
  );
  if (copyBtn) {
    copyBtn.onclick = function () {
      copyButton(copyBtn, url);
    };
  }
  const openBtn = modal.querySelector<HTMLButtonElement>(
    "[data-external-open]"
  );
  if (openBtn) {
    openBtn.onclick = function () {
      getConfig().openUrl(url);
      closeModal(modal);
    };
  }
  return modal;
}

export function openExternalUrl(url: string): void {
  if (!url) return;
  externalUrlModal(url, { text: escapeHtml(t("links.hint")) });
}
