import { getConfig } from "./config";
import { bindDisclosures, disclosureItem } from "./disclosure";
import { t } from "./i18n";
import { externalUrlModal } from "./links";
import { createModal } from "./modal";
import { textBox } from "./text-box";
import { showError } from "./toast";
import { escapeHtml } from "./utils";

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
        .map(function (item, index) {
          const textKeys = Array.isArray(item.licenseText)
            ? item.licenseText
            : item.licenseText
              ? [item.licenseText]
              : [];
          let textBlocks = "";
          textKeys.forEach(function (key) {
            const licenseText = data.texts && data.texts[key];
            if (!licenseText) return;
            textBlocks += textBox(escapeHtml(licenseText));
          });
          const hasText = !!textBlocks;
          const source = item.source || item.url || "";
          return disclosureItem({
            id: "wb-license-item-" + index,
            title: item.name || "",
            titleAction: source || undefined,
            subtitle: item.author
              ? t("links.author", { author: item.author })
              : undefined,
            subline: item.subline,
            tag: item.license,
            content: hasText ? textBlocks : undefined
          });
        })
        .join("")
    : '<div class="wb-license-empty">' +
      escapeHtml(t("links.noLicenses")) +
      "</div>";

  const modal = createModal({
    title: t("settings.thirdPartyLicenses"),
    subtitle: t("links.licensesSubtitle"),
    body: '<div class="wb-disclosure-list">' + body + "</div>",
    size: "lg",
    fill: true
  });
  bindDisclosures(modal);
  modal
    .querySelectorAll<HTMLButtonElement>("[data-disclosure-action]")
    .forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const source = btn.dataset.disclosureAction || "";
        if (source) externalUrlModal(source);
      });
    });
}
