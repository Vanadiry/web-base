import { getConfig } from "./config";
import { t } from "./i18n";
import { closeModal, createModal } from "./modal";
import { copyToClipboard, escapeAttr, escapeHtml } from "./utils";

export interface ExternalUrlOptions {
  text?: string;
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

export function modalLinkRow(url: string): string {
  const urlAttr = escapeAttr(url);
  return (
    '<div class="wb-modal-link-row">' +
    '<span class="wb-modal-link-url select-text" title="' +
    urlAttr +
    '">' +
    highlightLinkHost(url) +
    "</span>" +
    "</div>"
  );
}

export function externalUrlModal(
  url: string,
  opts: ExternalUrlOptions = {}
): HTMLDivElement {
  const urlAttr = escapeAttr(url);
  const modal = createModal({
    title: t("links.title"),
    subtitle: opts.text,
    body: modalLinkRow(url),
    footer:
      '<button type="button" data-url="' +
      urlAttr +
      '" data-autofocus data-external-copy class="wb-btn flex-1">' +
      escapeHtml(t("common.copy")) +
      "</button>" +
      '<button type="button" data-external-open class="wb-btn wb-btn-primary flex-1">' +
      escapeHtml(t("common.open")) +
      "</button>",
    headerDivider: true
  });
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
  externalUrlModal(url, { text: t("links.hint") });
}
