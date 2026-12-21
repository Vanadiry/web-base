import { getConfig } from "./config";
import { t } from "./i18n";
import { closeModal, createModal } from "./modal";
import { copyToClipboard, escapeAttr, escapeHtml } from "./utils";

export interface ExternalUrlOptions {
  text?: string;
}

export type LinkHighlightKind = "url" | "command" | "path";

export type LinkHighlightTone = "primary" | "success";

export interface LinkHighlightOptions {
  /** 高亮模式：url / command / path，默认 url */
  kind?: LinkHighlightKind;
  /** url 模式只高亮域名 */
  hostOnly?: boolean;
  /** url 模式是否高亮路径最后一段文件名，默认 true */
  filename?: boolean;
  /** 高亮颜色语义，默认 primary */
  tone?: LinkHighlightTone;
}

interface CopyButtonState {
  timer: number;
  nodes: Node[];
  minWidth: string;
}

const copyButtonStates = new WeakMap<HTMLElement, CopyButtonState>();

function resolveCopyButtonAutoWidth(btn: HTMLElement): boolean {
  const raw = btn.dataset.autoWidth;
  if (raw === undefined) return getConfig().button.autoWidth;
  return raw !== "false" && raw !== "0" && raw !== "off";
}

function restoreCopyButton(btn: HTMLElement): void {
  const state = copyButtonStates.get(btn);
  if (!state) return;
  window.clearTimeout(state.timer);
  btn.replaceChildren(...state.nodes);
  btn.style.minWidth = state.minWidth;
  copyButtonStates.delete(btn);
}

export function copyButton(btn: HTMLElement, text?: string): void {
  restoreCopyButton(btn);
  const nodes = Array.from(btn.childNodes);
  const minWidth = btn.style.minWidth;
  if (!resolveCopyButtonAutoWidth(btn)) {
    const width = btn.getBoundingClientRect().width;
    if (width > 0) btn.style.minWidth = width + "px";
  }
  const apply = function (label: string): void {
    btn.textContent = label;
    const timer = window.setTimeout(function () {
      restoreCopyButton(btn);
    }, 1500);
    copyButtonStates.set(btn, { timer, nodes, minWidth });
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

function urlHighlightRanges(
  value: string,
  hostOnly: boolean,
  highlightFilename: boolean
): Array<[number, number]> {
  let hostStart = -1;
  if (value.indexOf("//") === 0) hostStart = 2;
  else {
    const schemeEnd = value.indexOf("://");
    if (schemeEnd >= 0) hostStart = schemeEnd + 3;
  }
  if (hostStart < 0) return [];
  try {
    new URL(hostStart === 2 ? "https:" + value : value);
  } catch (_) {
    return [];
  }

  let hostEnd = hostStart;
  while (hostEnd < value.length && "/?#".indexOf(value[hostEnd]) < 0) {
    hostEnd++;
  }
  const ranges: Array<[number, number]> = [];
  if (hostEnd > hostStart) ranges.push([hostStart, hostEnd]);
  if (!hostOnly && highlightFilename) {
    let pathEnd = value.length;
    const query = value.search(/[?#]/);
    if (query >= 0) pathEnd = query;
    const slash = value.lastIndexOf("/", pathEnd - 1);
    if (slash >= hostEnd && slash + 1 < pathEnd) {
      ranges.push([slash + 1, pathEnd]);
    }
  }
  return ranges;
}

function commandHighlightRanges(value: string): Array<[number, number]> {
  let start = 0;
  while (start < value.length && /\s/.test(value[start])) start++;
  if (start >= value.length) return [];
  let end = start;
  while (end < value.length && !/\s/.test(value[end])) end++;
  return [[start, end]];
}

function pathHighlightRanges(value: string): Array<[number, number]> {
  if (!value) return [];
  const slash = Math.max(value.lastIndexOf("/"), value.lastIndexOf("\\"));
  if (slash < 0) return [[0, value.length]];
  if (slash + 1 >= value.length) return [];
  return [[slash + 1, value.length]];
}

function wrapHighlightRanges(
  value: string,
  ranges: Array<[number, number]>,
  tone: LinkHighlightTone
): string {
  if (!ranges.length) return escapeHtml(value);
  const className =
    "wb-link-highlight" +
    (tone === "success" ? " wb-link-highlight-success" : "");
  const sorted = ranges
    .filter(function (range) {
      return range[0] < range[1];
    })
    .sort(function (a, b) {
      return a[0] - b[0];
    });
  let out = "";
  let pos = 0;
  sorted.forEach(function (range) {
    const start = Math.max(pos, range[0]);
    const end = Math.min(value.length, range[1]);
    if (end <= start) return;
    if (start > pos) out += escapeHtml(value.slice(pos, start));
    out +=
      '<span class="' +
      className +
      '">' +
      escapeHtml(value.slice(start, end)) +
      "</span>";
    pos = end;
  });
  out += escapeHtml(value.slice(pos));
  return out;
}

// 高亮链接文本：url 高亮域名与文件名，command 高亮首个单词，path 高亮文件名
export function highlightLink(
  text: string,
  options: LinkHighlightOptions = {}
): string {
  const value = String(text == null ? "" : text);
  const kind = options.kind || "url";
  const ranges =
    kind === "command"
      ? commandHighlightRanges(value)
      : kind === "path"
        ? pathHighlightRanges(value)
        : urlHighlightRanges(
            value,
            !!options.hostOnly,
            options.filename !== false
          );
  return wrapHighlightRanges(value, ranges, options.tone || "primary");
}

export function highlightLinkHost(text: string): string {
  return highlightLink(text, { hostOnly: true });
}

export function modalLinkRow(
  url: string,
  options: LinkHighlightOptions = {}
): string {
  const urlAttr = escapeAttr(url);
  return (
    '<div class="wb-modal-link-row">' +
    '<span class="wb-modal-link-url select-text" title="' +
    urlAttr +
    '">' +
    highlightLink(url, options) +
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
