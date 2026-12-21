import * as wb from "../dist/index.js";

const messages = {
  "common.cancel": "取消",
  "common.close": "关闭",
  "common.collapse": "收起",
  "common.confirm": "确认",
  "common.copied": "已复制",
  "common.copy": "复制",
  "common.copyFailed": "复制失败",
  "common.error": "错误",
  "common.expand": "展开",
  "common.info": "信息",
  "common.loading": "加载中",
  "common.open": "打开",
  "common.success": "成功",
  "common.warning": "警告",
  "links.author": "作者：{author}",
  "links.hint": "即将打开外部链接",
  "links.imagePreview": "图片预览",
  "links.licenseLoadFailed": "许可信息加载失败",
  "links.licensesSubtitle": "web-base 使用的开源组件与图标许可",
  "links.noLicenses": "暂无许可信息",
  "links.title": "外部链接",
  "nav.expandHeader": "展开顶栏",
  "settings.thirdPartyLicenses": "第三方许可"
};

wb.configure({
  locale: "zh-CN",
  assetsBase: ".",
  icons: { close: "close.svg" },
  tooltip: { pinnable: true },
  t(key, params) {
    let text = messages[key] || key;
    if (params) {
      text = text.replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(params, name)
          ? String(params[name])
          : match
      );
    }
    return text;
  }
});
wb.initTheme();
wb.initLoadBar();

const topbar = document.getElementById("topbar");
if (topbar) {
  topbar.innerHTML = `
    <div class="wb-topbar-inner">
      <div class="wb-topbar-group">
        <h1><a href="./index.html">web-base</a></h1>
      </div>
      <nav id="demo-tabs" class="wb-topbar-group demo-tabs" aria-label="Demo 分页"></nav>
      <div class="wb-topbar-spacer"></div>
      <div class="wb-topbar-group topbar-actions">
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-mode="auto" aria-label="跟随系统" title="跟随系统">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
        </button>
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-mode="dark" aria-label="深色" title="深色">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
          </svg>
        </button>
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-mode="light" aria-label="浅色" title="浅色">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>
        <span class="wb-topbar-separator" aria-hidden="true"></span>
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-color="default" aria-label="默认主题" title="默认">
          <span class="color-dot color-default"></span>
        </button>
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-color="pink" aria-label="粉色主题" title="粉色">
          <span class="color-dot color-pink"></span>
        </button>
        <button class="wb-btn wb-btn-ghost" type="button" data-theme-color="miku" aria-label="葱绿主题" title="葱绿">
          <span class="color-dot color-miku"></span>
        </button>
        <span class="wb-topbar-separator" aria-hidden="true"></span>
        <button class="wb-btn wb-btn-ghost" type="button" id="demo-toggle-subtopbar" aria-label="切换次要顶栏" title="切换次要顶栏">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <button class="wb-btn wb-btn-ghost" type="button" data-topbar-collapse aria-label="收起主顶栏" title="收起主顶栏">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>
      </div>
    </div>`;

  const subTopbar = document.createElement("header");
  subTopbar.id = "sub-topbar";
  subTopbar.className = "wb-topbar";
  subTopbar.innerHTML = `
    <div class="wb-topbar-inner">
      <div class="wb-topbar-group">
        <span class="topbar-meta">次要顶栏</span>
        <button class="wb-btn wb-btn-ghost wb-btn-xs" type="button" id="demo-sub-collapse-main">收起主顶栏</button>
        <button class="wb-btn wb-btn-ghost wb-btn-xs" type="button" id="demo-sub-collapse-all">收起所有</button>
        <button class="wb-btn wb-btn-ghost wb-btn-xs" type="button" id="demo-sub-expand-all">展开所有</button>
      </div>
      <div class="wb-topbar-spacer"></div>
      <div class="wb-topbar-group">
        <button class="wb-btn wb-btn-ghost" type="button" data-topbar-collapse aria-label="收起次要顶栏" title="收起次要顶栏">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>
      </div>
    </div>`;
  topbar.insertAdjacentElement("afterend", subTopbar);

  function syncThemeButtons() {
    const mode = wb.getThemePreference();
    const color = wb.getThemeColorPreference();
    topbar.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.getAttribute("data-theme-mode") === mode)
      );
    });
    topbar.querySelectorAll("[data-theme-color]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.getAttribute("data-theme-color") === color)
      );
    });
  }

  topbar.querySelectorAll("[data-theme-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      wb.setThemePreference(btn.getAttribute("data-theme-mode"));
      syncThemeButtons();
    });
  });
  topbar.querySelectorAll("[data-theme-color]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      wb.setThemeColorPreference(btn.getAttribute("data-theme-color"));
      syncThemeButtons();
    });
  });
  syncThemeButtons();
}

const tabs = document.getElementById("demo-tabs");
if (tabs) {
  const pages = [
    { id: "appearance", href: "./index.html", label: "外观" },
    { id: "controls", href: "./controls.html", label: "控件" },
    { id: "overlays", href: "./overlays.html", label: "浮层" },
    { id: "allinone", href: "./allinone.html", label: "嵌套" }
  ];
  const current = document.body.dataset.page || "appearance";
  tabs.innerHTML = pages
    .map(
      (page) =>
        '<a href="' +
        page.href +
        '" class="wb-btn wb-btn-ghost' +
        (page.id === current ? " is-active" : "") +
        '"' +
        (page.id === current ? ' aria-current="page"' : "") +
        ">" +
        page.label +
        "</a>"
    )
    .join("");
}

if (topbar) {
  const subTopbar = document.getElementById("sub-topbar");
  const toggleSub = document.getElementById("demo-toggle-subtopbar");
  if (toggleSub && subTopbar) {
    toggleSub.addEventListener("click", function () {
      wb.toggleTopbar("#sub-topbar");
      toggleSub.setAttribute(
        "aria-expanded",
        String(!wb.isTopbarCollapsed("#sub-topbar"))
      );
    });
  }
  const collapseMainBtn = document.getElementById("demo-sub-collapse-main");
  if (collapseMainBtn) {
    collapseMainBtn.addEventListener("click", function () {
      wb.collapseTopbar("#topbar");
    });
  }
  const collapseAllBtn = document.getElementById("demo-sub-collapse-all");
  if (collapseAllBtn) {
    collapseAllBtn.addEventListener("click", function () {
      wb.collapseAllTopbars();
    });
  }
  const expandAllBtn = document.getElementById("demo-sub-expand-all");
  if (expandAllBtn) {
    expandAllBtn.addEventListener("click", function () {
      wb.expandAllTopbars();
    });
  }
  wb.initTopbarBehavior({
    root: "#topbar",
    collapseButton: "[data-topbar-collapse]"
  });
  wb.initTopbarBehavior({
    root: "#sub-topbar",
    collapseButton: "[data-topbar-collapse]",
    defaultCollapsed: true
  });
}

export { wb, messages };
