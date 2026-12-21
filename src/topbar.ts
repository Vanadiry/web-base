import { t } from "./i18n";
import { prefersReducedMotion } from "./utils";

export interface TopbarOptions {
  /** 顶栏根元素或选择器，默认 #topbar；选择器可一次匹配多个顶栏 */
  root?: HTMLElement | string;
  /** 菜单按钮元素或根元素内的选择器 */
  menuButton?: Element | string;
  /** 下拉菜单元素或根元素内的选择器 */
  menu?: Element | string;
  /** 菜单箭头元素或根元素内的选择器 */
  menuChevron?: Element | string;
  /** 矮屏收起按钮元素或根元素内的选择器 */
  collapseButton?: Element | string;
  /** 恢复按钮元素或根元素内的选择器 */
  restoreButton?: Element | string;
  /** 收起时动画的外壳元素或选择器，默认最近的 .sticky 或顶栏根元素 */
  shell?: HTMLElement | string;
  /** 顶栏菜单互斥事件名，默认 web-base-menu */
  eventName?: string;
  /** 兼容旧配置，优先使用 menuButton */
  menuButtonId?: string;
  /** 兼容旧配置，优先使用 menu */
  menuId?: string;
  /** 兼容旧配置，优先使用 menuChevron */
  menuChevronId?: string;
  /** 兼容旧配置，优先使用 collapseButton */
  collapseButtonId?: string;
  /** 兼容旧配置，优先使用 restoreButton */
  restoreButtonId?: string;
  /** 可选实例标识，用于区分多个顶栏的菜单互斥 */
  instanceId?: string;
  /** 初始化时是否直接收起，默认 false */
  defaultCollapsed?: boolean;
  /** 多个顶栏全部收起时是否合并为一个恢复条，默认 true */
  mergeCollapsed?: boolean;
  expandLabel?: string;
  mobileBreakpoint?: number;
  collapseHeight?: number;
}

interface TopbarController {
  root: HTMLElement;
  shell: HTMLElement;
  mergeCollapsed: boolean;
  setMergedHidden: (hidden: boolean) => void;
  collapse: () => void;
  expand: () => void;
  toggle: () => void;
  isCollapsed: () => boolean;
}

let topbarSeq = 0;
let topbarInstanceCount = 0;
const topbarControllers: TopbarController[] = [];

function resolveRoots(value: TopbarOptions["root"]): HTMLElement[] {
  if (typeof document === "undefined") return [];
  if (value instanceof HTMLElement) return [value];
  if (typeof value === "string") {
    return Array.prototype.slice.call(
      document.querySelectorAll(value)
    ) as HTMLElement[];
  }
  const el = document.getElementById("topbar");
  return el ? [el] : [];
}

function resolveElement(
  root: HTMLElement,
  value: Element | string | undefined,
  legacyId?: string
): HTMLElement | null {
  if (value instanceof HTMLElement) return value;
  if (typeof value === "string") {
    return (root.querySelector(value) ||
      document.querySelector(value)) as HTMLElement | null;
  }
  return legacyId ? document.getElementById(legacyId) : null;
}

function resolveShell(
  root: HTMLElement,
  value: TopbarOptions["shell"]
): HTMLElement {
  if (value instanceof HTMLElement) return value;
  if (typeof value === "string") {
    const el = (root.querySelector(value) ||
      document.querySelector(value)) as HTMLElement | null;
    if (el) return el;
  }
  return root.closest<HTMLElement>(".sticky") || root;
}

function isMergedCollapsed(): boolean {
  return (
    topbarControllers.length > 1 &&
    topbarControllers.every(function (item) {
      return item.mergeCollapsed && item.isCollapsed();
    })
  );
}

function syncCollapsedBars(): void {
  const merged = isMergedCollapsed();
  topbarControllers.forEach(function (item, index) {
    item.setMergedHidden(merged && index > 0);
  });
}

function initSingleTopbar(
  tb: HTMLElement,
  options: TopbarOptions,
  rootsCount: number,
  index: number
): void {
  const eventName = options.eventName || "web-base-menu";
  const instanceId =
    options.instanceId || tb.id || "wb-topbar-" + ++topbarSeq + "-" + index;
  const expandLabel =
    options.expandLabel || t("nav.expandHeader") || "Expand header";
  const mobileBreakpoint = options.mobileBreakpoint ?? 800;
  const collapseHeight = options.collapseHeight ?? 600;
  tb.classList.add("wb-topbar");

  const menuBtn = resolveElement(
    tb,
    options.menuButton,
    options.menuButtonId || "nav-menu-btn"
  );
  const menu = resolveElement(tb, options.menu, options.menuId || "nav-menu");
  const menuChevron = resolveElement(
    tb,
    options.menuChevron,
    options.menuChevronId || "nav-menu-chevron"
  );
  let menuOpen = false;
  let menuTimer = 0;

  function setMenuOpen(open: boolean): void {
    if (!menu || !menuBtn) return;
    if (menuOpen === open && !menu.classList.contains("hidden")) return;
    menuOpen = open;
    clearTimeout(menuTimer);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (menuChevron) {
      menuChevron.style.transform = open ? "rotate(180deg)" : "";
    }
    if (open) {
      menu.classList.remove("hidden", "nav-menu-closing");
      // 重启动画，连续开关也能重新播放
      void menu.offsetWidth;
      menu.classList.add("nav-menu-open");
      window.dispatchEvent(new CustomEvent(eventName, { detail: instanceId }));
      return;
    }
    if (menu.classList.contains("hidden")) return;
    menu.classList.remove("nav-menu-open");
    menu.classList.add("nav-menu-closing");
    menuTimer = window.setTimeout(function () {
      menu.classList.add("hidden");
      menu.classList.remove("nav-menu-closing");
    }, 120);
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenuOpen(!menuOpen);
    });
    document.addEventListener("click", function (e) {
      if (!menuOpen) return;
      if (tb.contains(e.target as Node)) return;
      setMenuOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenuOpen(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= mobileBreakpoint) setMenuOpen(false);
    });
    window.addEventListener(eventName, function (e) {
      const detail = (e as CustomEvent).detail;
      if (detail !== instanceId) setMenuOpen(false);
    });
  }

  // 顶栏收起控制器：DOM 收起按钮和编程 API 共用
  const shell = resolveShell(tb, options.shell);
  shell.classList.add("header-shell");
  const collapseBtn = resolveElement(
    tb,
    options.collapseButton,
    options.collapseButtonId || "header-collapse-btn"
  );
  let restoreEl: HTMLButtonElement | null = null;
  let collapsed = false;
  let animating = false;
  let animTimer = 0;

  function ensureRestore(): HTMLButtonElement {
    if (restoreEl) return restoreEl;
    restoreEl = resolveElement(
      tb,
      options.restoreButton,
      options.restoreButtonId
    ) as HTMLButtonElement | null;
    if (!restoreEl) {
      restoreEl = shell.querySelector<HTMLButtonElement>(
        ".header-restore, #header-restore"
      );
    }
    if (!restoreEl) {
      restoreEl = document.createElement("button");
      restoreEl.type = "button";
      if (options.restoreButtonId) {
        restoreEl.id =
          rootsCount === 1
            ? options.restoreButtonId
            : options.restoreButtonId + "-" + (index + 1);
      } else if (rootsCount === 1 && tb.id === "topbar") {
        restoreEl.id = "header-restore";
      }
      restoreEl.setAttribute("aria-label", expandLabel);
      restoreEl.setAttribute("title", expandLabel);
      restoreEl.innerHTML = "<span></span>";
      shell.insertBefore(restoreEl, shell.firstChild);
    }
    restoreEl.classList.add("header-restore");
    restoreEl.addEventListener("click", function () {
      if (isMergedCollapsed()) expandAllTopbars();
      else setCollapsed(false);
    });
    return restoreEl;
  }

  function syncCollapsed(next: boolean): void {
    shell.classList.toggle("header-collapsed", next);
    if (topbarInstanceCount === 1) {
      document.body.classList.toggle("header-collapsed", next);
    }
  }

  function finishAnim(): void {
    animating = false;
    shell.style.height = "";
    shell.classList.remove("header-animating");
  }

  function setCollapsed(next: boolean): void {
    if (collapsed === next || animating) return;
    if (next) ensureRestore();
    collapsed = next;
    syncCollapsedBars();
    if (prefersReducedMotion()) {
      syncCollapsed(next);
      return;
    }
    animating = true;
    clearTimeout(animTimer);
    if (next) {
      const h = shell.offsetHeight;
      shell.style.height = h + "px";
      void shell.offsetHeight;
      shell.classList.add("header-animating");
      shell.style.height = "14px";
      animTimer = window.setTimeout(function () {
        syncCollapsed(true);
        finishAnim();
      }, 220);
      return;
    }
    syncCollapsed(false);
    shell.classList.add("header-animating");
    shell.style.height = "14px";
    void shell.offsetHeight;
    shell.style.height = shell.scrollHeight + "px";
    animTimer = window.setTimeout(finishAnim, 260);
  }

  if (collapseBtn) {
    collapseBtn.addEventListener("click", function () {
      setMenuOpen(false);
      setCollapsed(true);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && collapsed) setCollapsed(false);
  });
  window.addEventListener("resize", function () {
    if (collapsed && window.innerHeight >= collapseHeight) {
      setCollapsed(false);
    }
  });

  if (options.defaultCollapsed) {
    collapsed = true;
    ensureRestore();
    syncCollapsed(true);
  }

  let restoredDisplay = "";
  topbarControllers.push({
    root: tb,
    shell: shell,
    mergeCollapsed: options.mergeCollapsed !== false,
    setMergedHidden: function (hidden: boolean) {
      if (hidden) {
        if (!shell.style.display) restoredDisplay = shell.style.display;
        shell.style.display = "none";
      } else if (shell.style.display === "none") {
        shell.style.display = restoredDisplay;
      }
    },
    collapse: function () {
      setMenuOpen(false);
      setCollapsed(true);
    },
    expand: function () {
      setCollapsed(false);
    },
    toggle: function () {
      if (collapsed) {
        setCollapsed(false);
        return;
      }
      setMenuOpen(false);
      setCollapsed(true);
    },
    isCollapsed: function () {
      return collapsed;
    }
  });
  syncCollapsedBars();
}

export type TopbarTarget = HTMLElement | string;

function resolveControllers(target?: TopbarTarget): TopbarController[] {
  if (!target) {
    const def = topbarControllers.find(function (item) {
      return item.root.id === "topbar";
    });
    if (def) return [def];
    return topbarControllers.length ? [topbarControllers[0]] : [];
  }
  if (typeof target === "string") {
    const roots = Array.prototype.slice.call(
      document.querySelectorAll(target)
    ) as HTMLElement[];
    return topbarControllers.filter(function (item) {
      return roots.indexOf(item.root) >= 0;
    });
  }
  return topbarControllers.filter(function (item) {
    return item.root === target;
  });
}

export function collapseTopbar(target?: TopbarTarget): void {
  resolveControllers(target).forEach(function (controller) {
    controller.collapse();
  });
}

export function expandTopbar(target?: TopbarTarget): void {
  resolveControllers(target).forEach(function (controller) {
    controller.expand();
  });
}

export function toggleTopbar(target?: TopbarTarget): void {
  resolveControllers(target).forEach(function (controller) {
    controller.toggle();
  });
}

export function collapseAllTopbars(): void {
  topbarControllers.forEach(function (controller) {
    controller.collapse();
  });
}

export function expandAllTopbars(): void {
  topbarControllers.forEach(function (controller) {
    controller.expand();
  });
}

export function toggleAllTopbars(): void {
  topbarControllers.forEach(function (controller) {
    controller.toggle();
  });
}

export function isTopbarCollapsed(target?: TopbarTarget): boolean {
  return resolveControllers(target).some(function (controller) {
    return controller.isCollapsed();
  });
}

export function initTopbarBehavior(options: TopbarOptions = {}): void {
  const roots = resolveRoots(options.root).filter(function (root) {
    return !topbarControllers.some(function (item) {
      return item.root === root;
    });
  });
  if (!roots.length) return;
  topbarInstanceCount += roots.length;
  roots.forEach(function (root, index) {
    initSingleTopbar(root, options, roots.length, index);
  });
}
