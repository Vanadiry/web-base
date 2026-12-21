import { t } from "./i18n";
import { prefersReducedMotion } from "./utils";

export interface TopbarOptions {
  /** 顶栏菜单互斥事件名，默认 web-base-menu */
  eventName?: string;
  menuButtonId?: string;
  menuId?: string;
  menuChevronId?: string;
  collapseButtonId?: string;
  restoreButtonId?: string;
  expandLabel?: string;
  mobileBreakpoint?: number;
  collapseHeight?: number;
}

export function initTopbarBehavior(options: TopbarOptions = {}): void {
  const tb = document.getElementById("topbar");
  if (!tb) return;

  const eventName = options.eventName || "web-base-menu";
  const menuButtonId = options.menuButtonId || "nav-menu-btn";
  const menuId = options.menuId || "nav-menu";
  const menuChevronId = options.menuChevronId || "nav-menu-chevron";
  const collapseButtonId = options.collapseButtonId || "header-collapse-btn";
  const restoreButtonId = options.restoreButtonId || "header-restore";
  const expandLabel =
    options.expandLabel || t("nav.expandHeader") || "Expand header";
  const mobileBreakpoint = options.mobileBreakpoint ?? 800;
  const collapseHeight = options.collapseHeight ?? 600;

  const menuBtn = document.getElementById(menuButtonId);
  const menu = document.getElementById(menuId);
  const menuChevron = document.getElementById(menuChevronId);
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
      window.dispatchEvent(new CustomEvent(eventName, { detail: "topbar" }));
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
      if (detail !== "topbar") setMenuOpen(false);
    });
  }

  // 高度不足时手动收起整块顶栏
  const shell = tb.closest<HTMLElement>(".sticky") || tb.parentElement;
  const collapseBtn = document.getElementById(collapseButtonId);
  if (shell && collapseBtn) {
    shell.classList.add("header-shell");
    let restore = document.getElementById(
      restoreButtonId
    ) as HTMLButtonElement | null;
    if (!restore) {
      restore = document.createElement("button");
      restore.type = "button";
      restore.id = restoreButtonId;
      restore.setAttribute("aria-label", expandLabel);
      restore.setAttribute("title", expandLabel);
      restore.innerHTML = "<span></span>";
      shell.insertBefore(restore, shell.firstChild);
    }

    let collapsed = false;
    let animating = false;
    let animTimer = 0;

    function finishAnim(): void {
      animating = false;
      shell!.style.height = "";
      shell!.classList.remove("header-animating");
    }

    function setCollapsed(next: boolean): void {
      if (collapsed === next || animating) return;
      collapsed = next;
      if (prefersReducedMotion()) {
        document.body.classList.toggle("header-collapsed", next);
        return;
      }
      animating = true;
      clearTimeout(animTimer);
      if (next) {
        const h = shell!.offsetHeight;
        shell!.style.height = h + "px";
        void shell!.offsetHeight;
        shell!.classList.add("header-animating");
        shell!.style.height = "14px";
        animTimer = window.setTimeout(function () {
          document.body.classList.add("header-collapsed");
          finishAnim();
        }, 220);
        return;
      }
      document.body.classList.remove("header-collapsed");
      shell!.classList.add("header-animating");
      shell!.style.height = "14px";
      void shell!.offsetHeight;
      shell!.style.height = shell!.scrollHeight + "px";
      animTimer = window.setTimeout(finishAnim, 260);
    }

    collapseBtn.addEventListener("click", function () {
      setMenuOpen(false);
      setCollapsed(true);
    });
    restore.addEventListener("click", function () {
      setCollapsed(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && collapsed) setCollapsed(false);
    });
    window.addEventListener("resize", function () {
      if (collapsed && window.innerHeight >= collapseHeight) {
        setCollapsed(false);
      }
    });
  }
}
