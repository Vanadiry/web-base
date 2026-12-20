import { getConfig } from "./config";
import { t } from "./i18n";
import { externalUrlModal } from "./links";
import { createModal } from "./modal";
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
              '<div class="wb-license-text-frame">' +
              '<div class="wb-license-text scroll-area scroll-area-thin select-text">' +
              escapeHtml(licenseText) +
              "</div>" +
              "</div>";
          });
          const hasText = !!textBlocks;
          const source = item.source || item.url || "";
          const content =
            '<div class="wb-license-main">' +
            '<div class="wb-license-title-row">' +
            (source
              ? '<button type="button" data-license-source="' +
                escapeAttr(source) +
                '" class="wb-license-name wb-license-source">' +
                escapeHtml(item.name || "") +
                "</button>"
              : '<span class="wb-license-name">' +
                escapeHtml(item.name || "") +
                "</span>") +
            (item.author
              ? '<span class="wb-license-author">' +
                escapeHtml(t("links.author", { author: item.author })) +
                "</span>"
              : "") +
            "</div>" +
            (item.subline
              ? '<div class="wb-license-subline">' +
                escapeHtml(item.subline) +
                "</div>"
              : "") +
            "</div>" +
            '<span class="wb-license-tag">' +
            escapeHtml(item.license || "") +
            "</span>" +
            (hasText
              ? '<span class="license-chevron wb-license-chevron"></span>'
              : "");
          if (!hasText) {
            return (
              '<div class="wb-license-item">' +
              '<div class="wb-license-head">' +
              content +
              "</div>" +
              "</div>"
            );
          }
          return (
            '<details class="wb-license-item">' +
            '<summary class="wb-license-head wb-license-summary">' +
            content +
            "</summary>" +
            '<div class="wb-license-body">' +
            textBlocks +
            "</div>" +
            "</details>"
          );
        })
        .join("")
    : '<div class="wb-license-empty">' +
      escapeHtml(t("links.noLicenses")) +
      "</div>";

  const modal = createModal({
    title: t("settings.thirdPartyLicenses"),
    subtitle: t("links.licensesSubtitle"),
    body: '<div class="wb-license-list">' + body + "</div>",
    size: "lg",
    fill: true
  });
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
