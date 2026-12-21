import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const wb = await import("../dist/index.js");

function makeDocumentStub() {
  const attrs = new Map();
  const classes = new Set();
  const documentElement = {
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
        return classes.has(name);
      },
      contains(name) {
        return classes.has(name);
      }
    },
    dataset: {},
    setAttribute(name, value) {
      attrs.set(name, value);
    },
    removeAttribute(name) {
      attrs.delete(name);
    },
    hasAttribute(name) {
      return attrs.has(name);
    }
  };
  globalThis.document = { documentElement };
  return { attrs, classes, documentElement };
}

function makeBrowserStub({ lightMatches = false } = {}) {
  const dom = makeDocumentStub();
  const storage = new Map();
  const listeners = new Map();
  const media = {
    matches: lightMatches,
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (listeners.get(type) === fn) listeners.delete(type);
    }
  };
  globalThis.window = {
    matchMedia() {
      return media;
    }
  };
  globalThis.localStorage = {
    getItem(key) {
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
    removeItem(key) {
      storage.delete(key);
    }
  };
  return { ...dom, storage, listeners, media };
}

test("escapeHtml / escapeAttr", () => {
  assert.equal(
    wb.escapeHtml(`<a href="x">&'`),
    "&lt;a href=&quot;x&quot;&gt;&amp;&#39;"
  );
  assert.equal(wb.escapeHtml(null), "");
  assert.equal(wb.escapeAttr(`a&b"<c>`), "a&amp;b&quot;<c>");
});

test("URL helpers", () => {
  Object.defineProperty(globalThis, "location", {
    value: { origin: "https://example.com" },
    configurable: true,
    writable: true
  });
  assert.equal(wb.absoluteUrl("//cdn.test/a.js"), "//cdn.test/a.js");
  assert.equal(wb.absoluteUrl("/api/x"), "https://example.com/api/x");
  assert.equal(wb.isAllowedUrl("https://example.com"), true);
  assert.equal(wb.isAllowedUrl("http://example.com"), true);
  assert.equal(wb.isAllowedUrl("/relative"), true);
  assert.equal(wb.isAllowedUrl("javascript:alert(1)"), false);
  assert.equal(wb.isAllowedUrl("data:text/html,x"), false);
});

test("switchHtml relies on checkbox checked state", () => {
  const checked = wb.switchHtml("demo-switch", true, {
    radius: "0.5rem",
    thumbRadius: "0.35rem",
    ariaLabel: "演示开关"
  });
  assert.match(checked, /\bchecked\b/);
  assert.match(checked, /--wb-switch-radius:0\.5rem/);
  assert.match(checked, /--wb-switch-thumb-radius:0\.35rem/);
  assert.equal(checked.includes("is-on"), false);

  const unchecked = wb.switchHtml("demo-switch-2", false, {
    disabled: true
  });
  assert.match(unchecked, /\bdisabled\b/);
  assert.equal(unchecked.includes("checked"), false);
  assert.equal(unchecked.includes("is-on"), false);
});

test("tooltip content blocks", () => {
  const header = wb.tooltipHeader({
    title: "A&B",
    subtitle: "<sub>"
  });
  assert.match(header, /wb-tooltip-header/);
  assert.match(header, /wb-tooltip-title/);
  assert.match(header, /\bA&amp;B\b/);
  assert.match(header, /wb-tooltip-subtitle/);
  assert.match(header, /&lt;sub&gt;/);
  assert.equal(wb.tooltipHeader({}), "");
  assert.match(wb.tooltipTitle("T"), /wb-tooltip-title/);
  assert.match(wb.tooltipSubtitle("S"), /wb-tooltip-subtitle/);

  const body = wb.tooltipBody('<a href="https://example.com">x</a>');
  assert.match(body, /wb-tooltip-body/);
  assert.match(body, /select-text/);

  assert.match(wb.tooltipDivider(), /wb-tooltip-divider/);
  assert.match(wb.tooltipDivider(), /role="separator"/);

  const link = wb.tooltipLinkRow("https://example.com/a?b=1");
  assert.match(link, /wb-tooltip-link-row/);
  assert.match(link, /wb-tooltip-link/);
  assert.match(link, /wb-link-highlight/);
  assert.match(link, /<span class="wb-link-highlight">example\.com<\/span>/);
  assert.match(link, /<span class="wb-link-highlight">a<\/span>\?b=1/);
  const labeled = wb.tooltipLinkRow("https://example.com", "Example & Co");
  assert.match(labeled, /Example &amp; Co/);
  assert.match(labeled, /title="https:\/\/example\.com"/);
  const command = wb.tooltipLinkRow("npm install foo", undefined, {
    kind: "command",
    tone: "success"
  });
  assert.match(command, /wb-link-highlight-success/);
  assert.match(command, />npm<\/span> install foo/);
});

test("highlightLink modes and escaping", () => {
  const full = wb.highlightLink("https://example.com:8443/a/b/file.zip?x=1#y");
  assert.match(
    full,
    /<span class="wb-link-highlight">example\.com:8443<\/span>/
  );
  assert.match(
    full,
    /<span class="wb-link-highlight">file\.zip<\/span>\?x=1#y/
  );

  const hostOnly = wb.highlightLink("https://example.com/a/file.zip", {
    hostOnly: true
  });
  assert.match(hostOnly, />example\.com<\/span>\/a\/file\.zip/);

  assert.equal(
    wb.highlightLink("https://example.com/a/"),
    'https://<span class="wb-link-highlight">example.com</span>/a/'
  );

  const relative = wb.highlightLink("//cdn.example.com/lib/file.js");
  assert.match(
    relative,
    /^\/\/<span class="wb-link-highlight">cdn\.example\.com<\/span>\//
  );

  assert.equal(
    wb.highlightLink('javascript:alert("<x>")'),
    "javascript:alert(&quot;&lt;x&gt;&quot;)"
  );

  const command = wb.highlightLink("  git   status", {
    kind: "command",
    tone: "success"
  });
  assert.match(
    command,
    /^  <span class="wb-link-highlight wb-link-highlight-success">git<\/span>/
  );

  const path = wb.highlightLink("C:\\Program Files\\app\\run.exe", {
    kind: "path"
  });
  assert.match(path, /\\<span class="wb-link-highlight">run\.exe<\/span>$/);

  assert.match(
    wb.highlightLinkHost("https://example.com/file.zip"),
    /example\.com<\/span>\/file\.zip/
  );
  const row = wb.modalLinkRow("https://example.com/a/file.zip");
  assert.match(row, /<span class="wb-link-highlight">example\.com<\/span>/);
  assert.match(row, /<span class="wb-link-highlight">file\.zip<\/span>/);
});

test("slider html / fill sync / bind", () => {
  const html = wb.sliderHtml("vol", 25, {
    min: 0,
    max: 100,
    step: 5,
    ariaLabel: "音量",
    disabled: true,
    color: "red",
    trackHeight: "6px",
    trackRadius: "2px",
    thumbSize: "18px",
    thumbRadius: "4px"
  });
  assert.match(html, /id="vol"/);
  assert.match(html, /type="range"/);
  assert.match(html, /aria-label="音量"/);
  assert.match(html, /\bdisabled\b/);
  assert.match(html, /--wb-slider-fill:25%/);
  assert.match(html, /--wb-slider-thumb-size:18px/);
  assert.match(html, /--wb-slider-track-height:6px/);
  assert.match(html, /--wb-slider-color:red/);

  const styleProps = new Map();
  const listeners = new Map();
  const input = {
    min: "0",
    max: "100",
    value: "25",
    style: {
      setProperty(name, value) {
        styleProps.set(name, value);
      }
    },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      if (listeners.get(type) === fn) listeners.delete(type);
    }
  };
  const changes = [];
  const unbind = wb.bindSlider(input, (value) => changes.push(value));
  assert.equal(styleProps.get("--wb-slider-fill"), "25%");
  input.value = "80";
  listeners.get("input")();
  assert.equal(styleProps.get("--wb-slider-fill"), "80%");
  assert.deepEqual(changes, [80]);
  unbind();
  assert.equal(listeners.has("input"), false);

  input.min = "-50";
  input.max = "50";
  input.value = "0";
  wb.syncSlider(input);
  assert.equal(styleProps.get("--wb-slider-fill"), "50%");
});

test("disclosureItem helper", () => {
  const open = wb.disclosureItem({
    id: "item-a",
    title: "A&B",
    subtitle: "MIT",
    subline: "<line>",
    tag: "Apache-2.0",
    titleAction: "https://example.com",
    content: "<div>body</div>",
    open: true
  });
  assert.match(open, /id="item-a"/);
  assert.match(open, /is-open/);
  assert.match(open, /wb-disclosure-link/);
  assert.match(open, /data-disclosure-action="https:\/\/example\.com"/);
  assert.match(open, /aria-expanded="true"/);
  assert.match(open, /A&amp;B/);
  assert.match(open, /&lt;line&gt;/);
  assert.equal(open.includes(' inert aria-hidden="true"'), false);

  const closed = wb.disclosureItem({
    id: "item-b",
    title: "Closed",
    content: "<div>body</div>"
  });
  assert.match(closed, /aria-expanded="false"/);
  assert.match(closed, / inert aria-hidden="true"/);
  assert.match(closed, /data-wb-disclosure-toggle/);

  const link = wb.disclosureItem({
    title: "Link",
    titleHref: "https://example.com",
    titleTarget: "_blank"
  });
  assert.match(link, /href="https:\/\/example\.com"/);
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener noreferrer"/);
  assert.match(link, /wb-disclosure-static/);
  assert.equal(link.includes("data-wb-disclosure-toggle"), false);
});

test("highlightText", () => {
  assert.equal(wb.highlightText("a&b", ""), "a&amp;b");
  const one = wb.highlightText("魔法少女小圆", "魔法");
  assert.match(one, /<span class="wb-text-highlight">魔法<\/span>少女小圆/);
  const many = wb.highlightText("Alpha beta ALPHA", ["alpha", "beta"]);
  assert.match(many, /<span class="wb-text-highlight">Alpha<\/span>/);
  assert.match(many, /<span class="wb-text-highlight">ALPHA<\/span>/);
  const strict = wb.highlightText("Alpha alpha", "alpha", {
    caseSensitive: true
  });
  assert.equal(
    strict.includes('<span class="wb-text-highlight">Alpha</span>'),
    false
  );
  const escaped = wb.highlightText("<script>", "script");
  assert.match(
    escaped,
    /&lt;<span class="wb-text-highlight">script<\/span>&gt;/
  );
});

test("card helper", () => {
  const row = wb.card({
    href: "/subject?id=1",
    image: "/cover.jpg",
    title: "标题",
    subtitle: "副标题",
    detail: "详情",
    trailing: "#123",
    highlight: "标",
    target: "_blank"
  });
  assert.match(row, /^<a /);
  assert.match(row, /class="wb-card wb-card-row"/);
  assert.match(row, /href="\/subject\?id=1"/);
  assert.match(row, /rel="noopener noreferrer"/);
  assert.match(row, /class="wb-card-media"/);
  assert.match(row, /<span class="wb-text-highlight">标<\/span>题/);
  assert.match(row, /class="wb-card-trailing">#123<\/span>/);
  const limited = wb.card({
    title: "标题",
    detail: "很长很长的详情文本，中间包含高亮词，后面还有更多内容",
    highlight: "高亮词",
    lines: { detail: 1 },
    lineChars: 8
  });
  assert.match(
    limited,
    /class="wb-card-detail wb-card-clamp" style="--wb-card-lines:1"/
  );
  assert.match(limited, /<span class="wb-text-highlight">高亮词<\/span>/);
  assert.equal(limited.includes("…"), true);

  const action = wb.card({
    action: "open-item",
    title: "Action",
    iconName: "refresh"
  });
  assert.match(action, /^<button /);
  assert.match(action, /data-card-action="open-item"/);

  const text = wb.card({
    text: "第一行\n许可正文",
    highlight: "许可",
    maxHeight: "8rem"
  });
  assert.match(text, /class="wb-card wb-text-box"/);
  assert.match(text, /--wb-text-box-max-height:8rem/);
  assert.match(text, /<span class="wb-text-highlight">许可<\/span>正文/);
  assert.match(text, /第一行\n/);

  const rich = wb.card({
    content:
      wb.cardSection("第一段") +
      wb.cardDivider() +
      wb.cardSection("第二段", { className: "extra" })
  });
  assert.match(rich, /^<div class="wb-card">/);
  assert.match(rich, /class="wb-card-content"/);
  assert.match(rich, /class="wb-card-section">第一段<\/div>/);
  assert.match(rich, /class="wb-card-section extra">第二段<\/div>/);
  assert.match(rich, /class="wb-card-divider" role="separator"/);

  const surface = wb.card({
    bordered: true,
    elevated: true,
    radius: "var(--radius-modal)",
    content: wb.cardSection("surface")
  });
  assert.match(surface, /class="wb-card wb-card-bordered wb-card-elevated"/);
  assert.match(surface, /style="--wb-card-radius:var\(--radius-modal\)"/);
  const overlay = wb.card({ overlay: true, text: "overlay" });
  assert.match(overlay, /class="wb-card wb-text-box wb-card-overlay"/);
  const titledSection = wb.cardSection("标题", {
    title: true,
    className: "extra"
  });
  assert.match(
    titledSection,
    /class="wb-card-section wb-card-section-title extra"/
  );
});

test("textBox helper", () => {
  const html = wb.textBox("line 1\nline 2", {
    maxHeight: "8rem",
    scrollbar: "hidden",
    className: "extra"
  });
  assert.match(html, /class="wb-card wb-text-box extra"/);
  assert.match(
    html,
    /class="wb-text-box-content scroll-area select-text scroll-area-hidden"/
  );
  assert.match(html, /--wb-text-box-max-height:8rem/);
  assert.match(html, /line 1\nline 2/);
  const defaultHtml = wb.textBox("x");
  assert.match(defaultHtml, /scroll-area-thin/);
});

test("footer helper", () => {
  const html = wb.footer({
    title: "Seshat",
    text: ["版本 3.0.0", "Copyright"],
    meta: [
      "AGPL-3.0-only",
      { label: "仓库", href: "https://example.com", target: "_blank" },
      { label: "第三方许可", action: "licenses" }
    ],
    className: "extra"
  });
  assert.match(html, /^<footer class="wb-footer extra">/);
  assert.match(html, /class="wb-footer-title">Seshat<\/div>/);
  assert.match(html, /版本 3\.0\.0/);
  assert.match(html, /class="wb-footer-row"/);
  assert.match(html, /class="wb-footer-separator"/);
  assert.match(html, /href="https:\/\/example\.com"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /data-footer-action="licenses"/);
  assert.equal(wb.footer({ title: "Only" }).includes("wb-footer-row"), false);
});

test("buttonOverlay helper", () => {
  wb.configure({ icons: { refresh: "/refresh.svg" } });
  const byName = wb.buttonOverlay({
    iconName: "refresh",
    always: true,
    border: true,
    className: "extra"
  });
  assert.match(
    byName,
    /class="wb-overlay wb-overlay-always wb-overlay-bordered extra"/
  );
  assert.match(byName, /src="\/refresh\.svg"/);
  assert.match(byName, /aria-hidden="true"/);

  const custom = wb.buttonOverlay({ html: "<svg></svg>" });
  assert.match(custom, /<svg><\/svg>/);
  assert.equal(wb.buttonOverlay().includes("wb-overlay-always"), false);
});

test("sectionTitle helper", () => {
  const html = wb.sectionTitle("A&B", {
    extra: '<span class="count">3</span>',
    className: "mb-3",
    labelClassName: "text-sm",
    id: "sec-a"
  });
  assert.match(html, /wb-section-title/);
  assert.match(html, /wb-section-bar/);
  assert.match(html, /A&amp;B/);
  assert.match(html, /class="wb-section-title-label text-sm"/);
  assert.match(html, /id="sec-a"/);
  assert.match(html, /<span class="count">3<\/span>/);

  const asH2 = wb.sectionTitle("Title", { as: "h2" });
  assert.match(asH2, /<h2 class="wb-section-title-label">Title<\/h2>/);
  assert.match(wb.sectionTitle("Fallback", { as: "script" }), /<h3/);
});

test("modal block helpers", () => {
  wb.configure({ icons: { close: "/close.svg" } });
  const header = wb.modalHeader({
    title: "A&B",
    subtitle: "<sub>",
    closeLabel: "Close"
  });
  assert.match(header, /wb-modal-header/);
  assert.match(header, /A&amp;B/);
  assert.match(header, /&lt;sub&gt;/);
  assert.match(header, /data-modal-close/);
  assert.match(header, /\/close\.svg/);

  assert.equal(header.includes("wb-modal-header-divided"), false);
  assert.match(
    wb.modalHeader({ title: "Divided", divider: true }),
    /wb-modal-header-divided/
  );

  const body = wb.modalBody("<p>x</p>");
  assert.match(body, /wb-modal-body/);
  assert.match(body, /scroll-area-thin/);
  assert.match(wb.modalBody("x", { scroll: false }), /wb-modal-body-static/);

  assert.match(wb.modalFooter("<button>x</button>"), /wb-modal-footer/);
  assert.equal(
    wb.modalFooter("<button>x</button>").includes("wb-modal-footer-divided"),
    false
  );
  assert.match(
    wb.modalFooter("<button>x</button>", { divider: true }),
    /wb-modal-footer-divided/
  );
  assert.match(wb.modalDivider(), /wb-modal-divider/);
  assert.match(
    wb.modalHeader({ title: "No close", close: false }),
    /^(?!.*data-modal-close).*$/
  );
  const link = wb.modalLinkRow("https://example.com/a?b=1");
  assert.match(link, /wb-modal-link-row/);
  assert.match(link, /https:\/\/example\.com/);
  wb.configure({});
});

test("scrollAreaClass combinations", () => {
  assert.equal(wb.scrollAreaClass(), "scroll-area");
  assert.equal(
    wb.scrollAreaClass({
      axis: "x",
      scrollbar: "hidden",
      className: "flex-1 min-h-0"
    }),
    "scroll-area scroll-area-x scroll-area-hidden flex-1 min-h-0"
  );
  assert.equal(
    wb.scrollAreaClass({ axis: "both", scrollbar: "thin" }),
    "scroll-area scroll-area-both scroll-area-thin"
  );
  assert.equal(wb.scrollAreaClass({ scrollbar: "auto" }), "scroll-area");
});

test("configure merges defaults and applies style flags", () => {
  const dom = makeDocumentStub();
  const cfg = wb.configure({
    locale: "en-US",
    theme: { defaultMode: "dark" },
    style: { disableSelection: false, customCursor: false },
    zIndex: { progress: 900 },
    icons: { close: "/x.svg" }
  });
  assert.equal(cfg.locale, "en-US");
  assert.equal(cfg.theme.defaultMode, "dark");
  assert.equal(cfg.theme.defaultColor, "default");
  assert.equal(cfg.zIndex.progress, 900);
  assert.equal(cfg.zIndex.toast, 300);
  assert.equal(cfg.toast.maxVisible, 100);
  assert.equal(cfg.button.autoWidth, false);
  assert.equal(cfg.tooltip.pinnable, false);
  assert.equal(cfg.icons.close, "/x.svg");
  assert.equal(dom.attrs.has("data-wb-allow-selection"), true);
  assert.equal(dom.attrs.has("data-wb-native-cursor"), true);
  assert.equal(dom.attrs.has("data-wb-native-scrollbar"), false);
  assert.equal(dom.attrs.has("data-wb-allow-image-drag"), false);

  const reset = wb.configure({});
  assert.equal(reset.locale, "zh-CN");
  assert.equal(reset.dynamicZIndex, true);
  assert.equal(dom.attrs.has("data-wb-allow-selection"), false);
  assert.equal(dom.attrs.has("data-wb-native-cursor"), false);
});

test("button autoWidth can be enabled", () => {
  makeDocumentStub();
  wb.configure({ button: { autoWidth: true } });
  assert.equal(wb.getConfig().button.autoWidth, true);
  wb.configure({});
  assert.equal(wb.getConfig().button.autoWidth, false);
});

test("tooltip pinnable can be enabled", () => {
  makeDocumentStub();
  wb.configure({ tooltip: { pinnable: true } });
  assert.equal(wb.getConfig().tooltip.pinnable, true);
  wb.configure({});
  assert.equal(wb.getConfig().tooltip.pinnable, false);
});

test("dynamicZIndex can be disabled", () => {
  const dom = makeDocumentStub();
  wb.configure({ dynamicZIndex: false });
  assert.equal(wb.getConfig().dynamicZIndex, false);
  assert.equal(wb.resolveLayerZIndex(300), 300);
  wb.configure({});
  assert.equal(wb.getConfig().dynamicZIndex, true);
  assert.equal(dom.attrs.has("data-wb-allow-selection"), false);
});

test("i18n flatten / messages / fallback", () => {
  const flat = wb.flattenI18n({
    _meta: "ignored",
    common: { hello: "Hello {name}" },
    title: "Title"
  });
  assert.deepEqual(flat, {
    "common.hello": "Hello {name}",
    title: "Title"
  });

  wb.setI18nMessages({ common: { hello: "你好 {name}" } }, "zh-CN");
  assert.equal(wb.getLocale(), "zh-CN");
  assert.equal(wb.t("common.hello", { name: "世界" }), "你好 世界");

  wb.configure({ t: (key) => "fallback:" + key });
  assert.equal(wb.t("missing.key"), "fallback:missing.key");
  wb.configure({});
  wb.setI18nMessages({});
});

test("web-base i18n key list is complete", () => {
  assert.equal(wb.WEB_BASE_I18N_KEY_LIST.length, 23);
  for (const key of [
    "common.cancel",
    "common.close",
    "common.collapse",
    "common.expand",
    "common.confirm",
    "common.success",
    "common.loading",
    "links.title",
    "links.imagePreview",
    "settings.thirdPartyLicenses"
  ]) {
    assert.ok(wb.WEB_BASE_I18N_KEY_LIST.includes(key), key);
  }

  const srcDir = new URL("../src/", import.meta.url);
  const used = new Set();
  for (const file of readdirSync(srcDir)) {
    if (!file.endsWith(".ts")) continue;
    const source = readFileSync(new URL(file, srcDir), "utf8");
    for (const match of source.matchAll(/\bt\(\s*"([^"]+)"/g)) {
      used.add(match[1]);
    }
    for (const match of source.matchAll(/titleKey:\s*"([^"]+)"/g)) {
      used.add(match[1]);
    }
  }
  for (const key of used) {
    assert.ok(
      wb.WEB_BASE_I18N_KEY_LIST.includes(key),
      "missing i18n key in WEB_BASE_I18N_KEYS: " + key
    );
  }
});

test("theme init / preference / color / dispose", () => {
  const dom = makeBrowserStub({ lightMatches: true });
  wb.configure({
    theme: {
      defaultMode: "auto",
      defaultColor: "default",
      colors: ["default", "pink", "miku"]
    }
  });
  wb.initTheme();
  assert.equal(dom.classes.has("light"), true);
  assert.equal(dom.documentElement.dataset.themeColor, "default");

  wb.setThemePreference("dark");
  assert.equal(dom.classes.has("light"), false);
  assert.equal(wb.getThemePreference(), "dark");
  assert.equal(dom.storage.get("theme"), "dark");

  wb.setThemeColorPreference("pink");
  assert.equal(dom.documentElement.dataset.themeColor, "pink");
  assert.equal(wb.getThemeColorPreference(), "pink");
  assert.equal(dom.storage.get("theme_color"), "pink");

  wb.setThemeColorPreference("not-allowed");
  assert.equal(dom.documentElement.dataset.themeColor, "default");

  assert.equal(dom.listeners.has("change"), true);
  wb.disposeTheme();
  assert.equal(dom.listeners.has("change"), false);
});

test("bindHoldConfirm state machine", async () => {
  function createElement() {
    const listeners = new Map();
    const styleProps = new Map();
    const el = {
      disabled: false,
      dataset: {},
      classList: {
        values: new Set(),
        contains(name) {
          return this.values.has(name);
        },
        add(name) {
          this.values.add(name);
        },
        remove(name) {
          this.values.delete(name);
        }
      },
      style: {
        setProperty(name, value) {
          styleProps.set(name, value);
        }
      },
      getAttribute() {
        return null;
      },
      addEventListener(type, fn, capture) {
        listeners.set(type + (capture ? ":capture" : ""), fn);
      },
      removeEventListener(type, fn, capture) {
        const key = type + (capture ? ":capture" : "");
        if (listeners.get(key) === fn) listeners.delete(key);
      },
      dispatch(type, event) {
        const key = type + (type === "click" ? ":capture" : "");
        const fn = listeners.get(key);
        if (fn) fn(event);
      }
    };
    return { el, listeners, styleProps };
  }

  const perfDesc = Object.getOwnPropertyDescriptor(globalThis, "performance");
  let currentTime = 0;
  Object.defineProperty(globalThis, "performance", {
    value: { now: () => currentTime },
    configurable: true
  });
  const frames = [];
  let nextFrameId = 1;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCaf = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextFrameId++;
    frames.push({ id, cb });
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    const index = frames.findIndex((frame) => frame.id === id);
    if (index >= 0) frames.splice(index, 1);
  };

  try {
    const a = createElement();
    const b = createElement();
    const states = [];
    const confirmed = [];
    const handleA = wb.bindHoldConfirm(a.el, {
      duration: 1500,
      armTimeout: 1000,
      completeDelay: 0,
      exclusive: true,
      onStateChange: (state) => states.push(state),
      onConfirm: () => confirmed.push("a")
    });
    assert.equal(handleA.getState(), "idle");
    assert.equal(a.el.classList.contains("wb-hold-confirm"), true);
    assert.equal(a.el.dataset.wbHoldState, "idle");
    assert.equal(a.styleProps.get("--wb-hold-progress"), "0%");

    a.el.dispatch("click", {
      preventDefault() {},
      stopImmediatePropagation() {}
    });
    assert.equal(handleA.getState(), "armed");
    assert.deepEqual(states, ["armed"]);

    currentTime = 0;
    a.el.dispatch("pointerdown", {
      pointerType: "mouse",
      button: 0,
      preventDefault() {}
    });
    assert.equal(handleA.getState(), "holding");
    assert.equal(frames.length, 1);
    frames.shift().cb(750);
    assert.equal(a.styleProps.get("--wb-hold-progress"), "50%");
    frames.shift().cb(1500);
    assert.equal(handleA.getState(), "idle");
    assert.equal(a.styleProps.get("--wb-hold-progress"), "100%");
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.deepEqual(confirmed, ["a"]);
    assert.equal(a.styleProps.get("--wb-hold-progress"), "0%");

    let prevented = false;
    let stopped = false;
    a.el.dispatch("click", {
      preventDefault() {
        prevented = true;
      },
      stopImmediatePropagation() {
        stopped = true;
      }
    });
    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.equal(handleA.getState(), "idle");

    a.el.dispatch("click", {
      preventDefault() {},
      stopImmediatePropagation() {}
    });
    const handleB = wb.bindHoldConfirm(b.el, { exclusive: true });
    b.el.dispatch("click", {
      preventDefault() {},
      stopImmediatePropagation() {}
    });
    assert.equal(handleB.getState(), "armed");
    assert.equal(handleA.getState(), "idle");

    currentTime = 2000;
    b.el.dispatch("pointerdown", {
      pointerType: "mouse",
      button: 0,
      preventDefault() {}
    });
    assert.equal(handleB.getState(), "holding");
    b.el.dispatch("pointerup", {});
    assert.equal(handleB.getState(), "armed");
    assert.equal(b.styleProps.get("--wb-hold-progress"), "0%");

    handleA.destroy();
    handleB.destroy();
    assert.equal(a.listeners.size, 0);
    assert.equal(b.listeners.size, 0);
    assert.equal(a.el.classList.contains("wb-hold-confirm"), false);
    assert.equal(b.el.classList.contains("wb-hold-confirm"), false);
  } finally {
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCaf;
    if (perfDesc) Object.defineProperty(globalThis, "performance", perfDesc);
    else delete globalThis.performance;
  }
});
