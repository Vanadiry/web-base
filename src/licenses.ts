import { getConfig } from "./config";
import { t } from "./i18n";
import { externalUrlModal } from "./links";
import { closeModal, showModal } from "./modal";
import { showError } from "./toast";
import { escapeAttr, escapeHtml } from "./utils";

export interface LicenseInfo {
  name?: string;
  author?: string;
  license?: string;
  source?: string;
  url?: string;
  subline?: string;
  licenseText?: string | string[];
}

export interface LicensesData {
  licenses?: LicenseInfo[];
  texts?: Record<string, string>;
}

let licensesPromise: Promise<LicensesData> | null = null;

function closeIconSrc(): string {
  const cfg = getConfig();
  if (cfg.icons.close) return cfg.icons.close;
  return cfg.assetsBase.replace(/\/$/, "") + "/svg/close.svg";
}

function licensesUrl(): string {
  return getConfig().assetsBase.replace(/\/$/, "") + "/licenses.json";
}

export function loadLicenses(): Promise<LicensesData> {
  if (!licensesPromise) {
    licensesPromise = fetch(licensesUrl()).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json() as Promise<LicensesData>;
    });
  }
  return licensesPromise;
}

export function clearLicensesCache(): void {
  licensesPromise = null;
}

export async function openLicensesModal(): Promise<void> {
  let data: LicensesData;
  try {
    data = await loadLicenses();
  } catch (_) {
    licensesPromise = null;
    showError(t("links.licenseLoadFailed"));
    return;
  }
  const items: LicenseInfo[] =
    data && Array.isArray(data.licenses) ? data.licenses : [];
  const body = items.length
    ? items
        .map(function (item) {
          const textKeys = Array.isArray(item.licenseText)
            ? item.licenseText
            : item.licenseText
              ? [item.licenseText]
              : [];
          let textBlocks = "";
          textKeys.forEach(function (key) {
            const licenseText = data.texts && data.texts[key];
            if (!licenseText) return;
            textBlocks +=
              '<div class="rounded-control border border-bord-mid bg-bg overflow-hidden">' +
              '<div class="p-3 text-xs text-sub leading-relaxed whitespace-pre-wrap select-text max-h-48 overflow-y-auto">' +
              escapeHtml(licenseText) +
              "</div>" +
              "</div>";
          });
          const hasText = !!textBlocks;
          const source = item.source || item.url || "";
          const content =
            '<div class="flex-1 min-w-0">' +
            '<div class="flex items-center gap-1.5 min-w-0">' +
            (source
              ? '<button type="button" data-license-source="' +
                escapeAttr(source) +
                '" class="truncate text-sm text-text hover:text-primary hover:underline cursor-pointer border-0 bg-transparent p-0">' +
                escapeHtml(item.name || "") +
                "</button>"
              : '<span class="truncate text-sm text-text">' +
                escapeHtml(item.name || "") +
                "</span>") +
            (item.author
              ? '<span class="shrink-0 text-xs text-sub">' +
                escapeHtml(t("links.author", { author: item.author })) +
                "</span>"
              : "") +
            "</div>" +
            (item.subline
              ? '<div class="mt-1 text-xs text-sub leading-relaxed break-words">' +
                escapeHtml(item.subline) +
                "</div>"
              : "") +
            "</div>" +
            '<span class="shrink-0 text-xs text-sub">' +
            escapeHtml(item.license || "") +
            "</span>" +
            (hasText
              ? '<span class="license-chevron shrink-0 text-sub"></span>'
              : "");
          if (!hasText) {
            return (
              '<div class="license-item border-b border-bord-light last:border-0">' +
              '<div class="flex items-center gap-3 px-2 py-2.5">' +
              content +
              "</div>" +
              "</div>"
            );
          }
          return (
            '<details class="license-item border-b border-bord-light last:border-0">' +
            '<summary class="flex items-center gap-3 px-2 py-2.5 rounded-control cursor-pointer list-none hover:bg-active transition-colors">' +
            content +
            "</summary>" +
            '<div class="px-2 pb-3 flex flex-col gap-2">' +
            textBlocks +
            "</div>" +
            "</details>"
          );
        })
        .join("")
    : '<div class="text-xs text-sub px-2 py-2">' +
      escapeHtml(t("links.noLicenses")) +
      "</div>";

  const modal = showModal(
    '<div class="flex flex-col flex-1 min-h-0">' +
      '<div class="flex items-center justify-between gap-4 pl-2 pb-2.5 mb-2.5 border-b border-bord-light shrink-0">' +
      '<div class="min-w-0">' +
      '<div class="text-base font-bold">' +
      escapeHtml(t("settings.thirdPartyLicenses")) +
      "</div>" +
      '<div class="text-xs text-sub truncate mt-0.5">' +
      escapeHtml(t("links.licensesSubtitle")) +
      "</div>" +
      "</div>" +
      '<button type="button" data-license-close aria-label="' +
      escapeAttr(t("common.close")) +
      '" class="modal-close"><img src="' +
      escapeAttr(closeIconSrc()) +
      '" alt="" draggable="false"></button>' +
      "</div>" +
      '<div class="flex-1 min-h-0 overflow-y-auto">' +
      body +
      "</div>" +
      "</div>",
    true,
    { fill: true }
  );
  const closeBtn = modal.querySelector<HTMLButtonElement>(
    "[data-license-close]"
  );
  if (closeBtn) {
    closeBtn.onclick = function () {
      closeModal(modal);
    };
  }
  modal
    .querySelectorAll<HTMLButtonElement>("[data-license-source]")
    .forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const source = btn.dataset.licenseSource || "";
        if (source) externalUrlModal(source);
      });
    });
}
