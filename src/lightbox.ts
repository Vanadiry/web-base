import { getConfig } from "./config";
import { iconSrc } from "./icons";
import { t } from "./i18n";
import { markLayer } from "./layers";
import { lockScroll, modalFocusables, unlockScroll } from "./modal";
import { motionDuration, prefersReducedMotion } from "./utils";

interface PointerPos {
  x: number;
  y: number;
}

export interface LightboxOptions {
  /** 信息面板标题，显示在关闭按钮下方（宽屏）或关闭按钮左侧（窄屏） */
  title?: string;
  /** 侧栏（宽屏）/ 底部（窄屏）的正文和附加内容，支持 HTML 字符串或 DOM 节点 */
  info?: string | Node;
  /** 无障碍标签，默认 links.imagePreview */
  ariaLabel?: string;
  /** 关闭按钮标签，默认 common.close */
  closeLabel?: string;
}

function hasInfoContent(info: LightboxOptions["info"]): boolean {
  if (typeof info === "string") return info.trim().length > 0;
  return typeof Node !== "undefined" && info instanceof Node;
}

export function showLightbox(src: string, options: LightboxOptions = {}): void {
  const existing = document.getElementById("lightbox");
  if (existing) existing.remove();
  const reduceMotion = prefersReducedMotion();
  const returnFocus = document.activeElement as HTMLElement | null;
  const hasTitle =
    typeof options.title === "string" && options.title.trim().length > 0;
  const hasBody = hasInfoContent(options.info);
  const hasInfo = hasTitle || hasBody;
  const closeLabel = options.closeLabel || t("common.close");

  const overlay = document.createElement("div");
  overlay.id = "lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute(
    "aria-label",
    options.ariaLabel || t("links.imagePreview")
  );
  overlay.className =
    "wb-lightbox" +
    (hasInfo ? " wb-lightbox-has-info" : "") +
    (hasTitle ? " wb-lightbox-has-title" : "");
  if (!reduceMotion) {
    overlay.style.transition =
      "opacity var(--wb-motion-base) var(--wb-ease-standard)";
  }
  overlay.style.opacity = reduceMotion ? "1" : "0";

  const layout = document.createElement("div");
  layout.className = "wb-lightbox-layout";

  const stage = document.createElement("div");
  stage.className = "wb-lightbox-stage";

  const wrap = document.createElement("div");
  wrap.className = "wb-lightbox-media";

  const img = document.createElement("img");
  img.alt = "";
  img.src = src;
  img.draggable = false;
  img.className = "wb-lightbox-image";
  img.style.cssText =
    "opacity:0;transform:scale(.95);" +
    (reduceMotion
      ? ""
      : "transition:opacity var(--wb-motion-base) var(--wb-ease-standard),transform var(--wb-motion-slow) var(--wb-ease-smooth)");
  wrap.appendChild(img);
  stage.appendChild(wrap);
  layout.appendChild(stage);

  let infoPanel: HTMLElement | null = null;
  if (hasInfo) {
    infoPanel = document.createElement("aside");
    infoPanel.className = "wb-lightbox-info";
    const infoScroll = document.createElement("div");
    infoScroll.className = "wb-lightbox-info-scroll scroll-area-thin";
    const infoContent = document.createElement("div");
    infoContent.className = "wb-lightbox-info-content select-text";
    if (hasTitle) {
      const titleEl = document.createElement("div");
      titleEl.className = "wb-lightbox-title";
      titleEl.textContent = options.title || "";
      infoContent.appendChild(titleEl);
    }
    if (hasBody) {
      const bodyEl = document.createElement("div");
      bodyEl.className = "wb-lightbox-info-body";
      if (typeof options.info === "string") {
        bodyEl.innerHTML = options.info;
      } else if (
        options.info &&
        typeof Node !== "undefined" &&
        options.info instanceof Node
      ) {
        bodyEl.appendChild(options.info);
      }
      infoContent.appendChild(bodyEl);
    }
    infoScroll.appendChild(infoContent);
    infoPanel.appendChild(infoScroll);
    layout.appendChild(infoPanel);
  }

  overlay.appendChild(layout);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "modal-close wb-lightbox-close";
  closeBtn.setAttribute("aria-label", closeLabel);
  closeBtn.title = closeLabel;
  const closeIcon = document.createElement("img");
  closeIcon.alt = "";
  closeIcon.draggable = false;
  closeIcon.src = iconSrc("close", "svg/close.svg");
  closeBtn.appendChild(closeIcon);
  closeBtn.onclick = closeLightbox;
  if (infoPanel) infoPanel.appendChild(closeBtn);
  else overlay.appendChild(closeBtn);

  document.body.appendChild(overlay);
  markLayer(overlay, "lightbox", getConfig().zIndex.lightbox);

  function stageViewport() {
    const rect = stage.getBoundingClientRect();
    const style = getComputedStyle(stage);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    const padTop = parseFloat(style.paddingTop) || 0;
    const padBottom = parseFloat(style.paddingBottom) || 0;
    return {
      left: rect.left + padLeft,
      top: rect.top + padTop,
      width: Math.max(0, rect.width - padLeft - padRight),
      height: Math.max(0, rect.height - padTop - padBottom),
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2
    };
  }

  function updateImageBounds(): void {
    const viewport = stageViewport();
    const maxWidth = Math.floor(viewport.width) + "px";
    const maxHeight = Math.floor(viewport.height) + "px";
    wrap.style.maxWidth = maxWidth;
    wrap.style.maxHeight = maxHeight;
    img.style.maxWidth = maxWidth;
    img.style.maxHeight = maxHeight;
  }

  updateImageBounds();
  overlay.getBoundingClientRect();
  lockScroll();
  closeBtn.focus({ preventScroll: true });

  if (reduceMotion) {
    overlay.classList.add("wb-lightbox-open");
  }
  requestAnimationFrame(function () {
    if (!reduceMotion) overlay.classList.add("wb-lightbox-open");
    overlay.style.opacity = "1";
    img.style.opacity = "1";
    img.style.transform = "scale(1)";
  });
  let clearImgTransitionTimer = window.setTimeout(function () {
    img.style.transition = "";
  }, motionDuration(320));

  let lightboxClosed = false;
  function handleLightboxKey(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }
    if (e.key !== "Tab") return;
    const items = modalFocusables(overlay);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !overlay.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !overlay.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }
  function closeLightbox(): void {
    if (lightboxClosed) return;
    lightboxClosed = true;
    clearTimeout(clearImgTransitionTimer);
    unlockScroll();
    document.removeEventListener("keydown", handleLightboxKey);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("resize", updateImageBounds);
    if (!reduceMotion) {
      overlay.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit)";
      img.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit), transform var(--wb-motion-base) var(--wb-ease-exit)";
    }
    overlay.classList.remove("wb-lightbox-open");
    overlay.style.opacity = "0";
    img.style.opacity = "0";
    img.style.transform = "scale(.95)";
    setTimeout(function () {
      overlay.remove();
      if (
        returnFocus &&
        document.contains(returnFocus) &&
        typeof returnFocus.focus === "function"
      ) {
        returnFocus.focus();
      }
    }, motionDuration(200));
  }
  document.addEventListener("keydown", handleLightboxKey);
  window.addEventListener("resize", updateImageBounds);

  // 缩放和拖拽：滚轮、双指捏合、单指平移、双击缩放
  let scale = 1;
  let tx = 0;
  let ty = 0;
  const pointers = new Map<number, PointerPos>();
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let pinchStartTx = 0;
  let pinchStartTy = 0;
  let pinchStartMx = 0;
  let pinchStartMy = 0;
  let pinchStartCx = 0;
  let pinchStartCy = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTx = 0;
  let dragStartTy = 0;
  let dragging = false;
  let downX = 0;
  let downY = 0;
  let moved = false;
  let lastTapTime = 0;
  let downOnBackdrop = false;

  function apply(): void {
    img.style.transform =
      "translate3d(" +
      Math.round(tx) +
      "px," +
      Math.round(ty) +
      "px,0) scale(" +
      scale +
      ")";
  }

  function imageCenter(): PointerPos {
    const r = wrap.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function clampPan(): void {
    const viewport = stageViewport();
    const r = wrap.getBoundingClientRect();
    const maxX = Math.max(0, (r.width * scale - viewport.width) / 2);
    const maxY = Math.max(0, (r.height * scale - viewport.height) / 2);
    tx = Math.max(-maxX, Math.min(maxX, tx));
    ty = Math.max(-maxY, Math.min(maxY, ty));
  }

  function setScale(next: number, px: number, py: number): void {
    next = Math.min(5, Math.max(1, next));
    if (next === scale) return;
    const c = imageCenter();
    const k = next / scale;
    tx = px - c.x - (px - c.x - tx) * k;
    ty = py - c.y - (py - c.y - ty) * k;
    scale = next;
    if (scale <= 1) {
      tx = 0;
      ty = 0;
    }
    clampPan();
    img.style.cursor = scale > 1 ? "grab" : "";
    apply();
  }

  function distance(a: PointerPos, b: PointerPos): number {
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }

  function midpoint(a: PointerPos, b: PointerPos): PointerPos {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function isInfoTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Node)) return false;
    if (closeBtn.contains(target)) return true;
    return !!infoPanel && infoPanel.contains(target);
  }

  function onPointerDown(e: PointerEvent): void {
    if (isInfoTarget(e.target)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    clearTimeout(clearImgTransitionTimer);
    img.style.transition = "";
    if (pointers.size === 0) {
      downOnBackdrop =
        e.target === overlay || e.target === stage || e.target === wrap;
    } else {
      downOnBackdrop = false;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downX = e.clientX;
      downY = e.clientY;
      moved = false;
      dragging = scale > 1;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartTx = tx;
      dragStartTy = ty;
    } else if (pointers.size === 2) {
      dragging = false;
      const pts = Array.from(pointers.values());
      const c = imageCenter();
      pinchStartDist = distance(pts[0], pts[1]);
      pinchStartScale = scale;
      pinchStartTx = tx;
      pinchStartTy = ty;
      const m = midpoint(pts[0], pts[1]);
      pinchStartMx = m.x;
      pinchStartMy = m.y;
      pinchStartCx = c.x;
      pinchStartCy = c.y;
    }
    try {
      overlay.setPointerCapture(e.pointerId);
    } catch (_) {}
  }

  function onPointerMove(e: PointerEvent): void {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.abs(e.clientX - downX) > 8 || Math.abs(e.clientY - downY) > 8) {
      moved = true;
    }
    if (pointers.size >= 2) {
      const pts = Array.from(pointers.values());
      const next = Math.min(
        5,
        Math.max(
          1,
          pinchStartScale * (distance(pts[0], pts[1]) / pinchStartDist)
        )
      );
      const k = next / pinchStartScale;
      const m = midpoint(pts[0], pts[1]);
      tx =
        m.x - pinchStartCx - (pinchStartMx - pinchStartCx - pinchStartTx) * k;
      ty =
        m.y - pinchStartCy - (pinchStartMy - pinchStartCy - pinchStartTy) * k;
      scale = next;
      if (scale <= 1) {
        tx = 0;
        ty = 0;
      }
      clampPan();
      img.style.cursor = scale > 1 ? "grab" : "";
      apply();
      return;
    }
    if (dragging && scale > 1) {
      tx = dragStartTx + (e.clientX - dragStartX);
      ty = dragStartTy + (e.clientY - dragStartY);
      clampPan();
      apply();
    }
  }

  function onPointerUp(e: PointerEvent): void {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const p = Array.from(pointers.values())[0];
      dragging = scale > 1;
      dragStartX = p.x;
      dragStartY = p.y;
      dragStartTx = tx;
      dragStartTy = ty;
      return;
    }
    if (pointers.size === 0) {
      dragging = false;
      if (!moved && downOnBackdrop && e.type === "pointerup") {
        downOnBackdrop = false;
        closeLightbox();
        return;
      }
      downOnBackdrop = false;
      if (!moved && e.pointerType !== "mouse") {
        const now = Date.now();
        if (now - lastTapTime < 300) {
          setScale(scale > 1 ? 1 : 2.5, e.clientX, e.clientY);
          lastTapTime = 0;
          return;
        }
        lastTapTime = now;
      }
      img.style.cursor = scale > 1 ? "grab" : "";
    }
  }

  overlay.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  stage.addEventListener(
    "wheel",
    function (ew: WheelEvent) {
      ew.preventDefault();
      clearTimeout(clearImgTransitionTimer);
      img.style.transition = "";
      setScale(scale * (1 - ew.deltaY * 0.005), ew.clientX, ew.clientY);
    },
    { passive: false }
  );

  // 鼠标双击复位
  stage.addEventListener("dblclick", function () {
    clearTimeout(clearImgTransitionTimer);
    img.style.transition = "";
    const viewport = stageViewport();
    setScale(1, viewport.centerX, viewport.centerY);
  });
}
