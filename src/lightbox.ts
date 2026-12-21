import { getConfig } from "./config";
import { t } from "./i18n";
import { markLayer } from "./layers";
import { lockScroll, unlockScroll } from "./modal";
import { motionDuration, prefersReducedMotion } from "./utils";

interface PointerPos {
  x: number;
  y: number;
}

export function showLightbox(src: string): void {
  const existing = document.getElementById("lightbox");
  if (existing) existing.remove();
  const reduceMotion = prefersReducedMotion();
  const returnFocus = document.activeElement as HTMLElement | null;
  const overlay = document.createElement("div");
  overlay.id = "lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", t("links.imagePreview"));
  overlay.className =
    "fixed inset-0 flex items-center justify-center bg-scrim-soft backdrop-blur-sm";
  if (!reduceMotion) {
    overlay.style.transition =
      "opacity var(--wb-motion-base) var(--wb-ease-standard)";
  }
  overlay.style.opacity = reduceMotion ? "1" : "0";

  const wrap = document.createElement("div");
  wrap.style.cssText =
    "position:relative;display:inline-block;max-width:90vw;max-height:90vh;max-height:min(90vh,90dvh)";
  const img = document.createElement("img");
  img.alt = "";
  img.src = src;
  img.className =
    "block border border-bord-light bg-surface-alt shadow-overlay";
  img.style.cssText =
    "max-width:90vw;max-height:90vh;max-height:min(90vh,90dvh);object-fit:contain;opacity:0;transform:scale(.95);" +
    (reduceMotion
      ? ""
      : "transition:opacity var(--wb-motion-base) var(--wb-ease-standard),transform var(--wb-motion-slow) var(--wb-ease-smooth)");
  wrap.appendChild(img);

  const bar = document.createElement("div");
  bar.style.cssText =
    "position:fixed;top:calc(16px + var(--safe-top));left:calc(16px + var(--safe-left));z-index:10;opacity:0;" +
    (reduceMotion
      ? ""
      : "transition:opacity var(--wb-motion-base) var(--wb-ease-standard)");
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = t("common.close");
  closeBtn.className = "wb-btn";
  closeBtn.onclick = closeLightbox;
  bar.appendChild(closeBtn);

  overlay.appendChild(bar);
  overlay.appendChild(wrap);
  document.body.appendChild(overlay);
  markLayer(overlay, "lightbox", getConfig().zIndex.lightbox);
  overlay.getBoundingClientRect();
  lockScroll();
  closeBtn.focus();

  requestAnimationFrame(function () {
    overlay.style.opacity = "1";
    img.style.opacity = "1";
    img.style.transform = "scale(1)";
    bar.style.opacity = "1";
  });
  let clearImgTransitionTimer = window.setTimeout(function () {
    img.style.transition = "";
  }, motionDuration(320));

  let lightboxClosed = false;
  function handleLightboxKey(e: KeyboardEvent): void {
    if (e.key === "Tab") {
      e.preventDefault();
      closeBtn.focus();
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
    if (!reduceMotion) {
      overlay.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit)";
      img.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit), transform var(--wb-motion-base) var(--wb-ease-exit)";
      bar.style.transition =
        "opacity var(--wb-motion-base) var(--wb-ease-exit)";
    }
    overlay.style.opacity = "0";
    img.style.opacity = "0";
    img.style.transform = "scale(.95)";
    bar.style.opacity = "0";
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

  overlay.style.touchAction = "none";
  img.draggable = false;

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
    const r = wrap.getBoundingClientRect();
    const maxX = Math.max(0, (r.width * scale - window.innerWidth) / 2);
    const maxY = Math.max(0, (r.height * scale - window.innerHeight) / 2);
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

  function onPointerDown(e: PointerEvent): void {
    if (bar.contains(e.target as Node)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (pointers.size === 0) downOnBackdrop = e.target === overlay;
    else downOnBackdrop = false;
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

  overlay.addEventListener(
    "wheel",
    function (ew: WheelEvent) {
      ew.preventDefault();
      setScale(scale * (1 - ew.deltaY * 0.005), ew.clientX, ew.clientY);
    },
    { passive: false }
  );

  // 鼠标双击复位
  overlay.addEventListener("dblclick", function () {
    setScale(1, window.innerWidth / 2, window.innerHeight / 2);
  });
}
