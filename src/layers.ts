export type FloatingLayer =
  | "modal"
  | "progress"
  | "lightbox"
  | "toast"
  | "tooltip";

const LAYER_GAP = 10;

// 当前已打开浮层中的最高 z-index；忽略没有内容的 Toast 区域
function currentTopZIndex(exclude?: Element | null): number {
  let max = 0;
  if (typeof document === "undefined") return max;
  const nodes = document.querySelectorAll<HTMLElement>("[data-wb-layer]");
  Array.prototype.forEach.call(nodes, function (el: HTMLElement) {
    if (el === exclude || !document.body.contains(el)) return;
    if (el.dataset.wbLayer === "toast" && !el.querySelector(".toast-card")) {
      return;
    }
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return;
    const value = parseInt(style.zIndex, 10);
    if (isFinite(value) && value > max) max = value;
  });
  return max;
}

// 浮层动态层级：保证在基础层级之上，并高于当前已打开的其他浮层
export function resolveLayerZIndex(
  base: number,
  exclude?: Element | null
): number {
  const top = currentTopZIndex(exclude);
  return top > 0 ? Math.max(base, top + LAYER_GAP) : base;
}

export function markLayer(
  el: HTMLElement,
  layer: FloatingLayer,
  base: number
): number {
  el.dataset.wbLayer = layer;
  const z = resolveLayerZIndex(base, el);
  el.style.zIndex = String(z);
  return z;
}
