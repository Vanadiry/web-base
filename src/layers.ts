import { getConfig } from "./config";

export type FloatingLayer =
  | "modal"
  | "progress"
  | "lightbox"
  | "toast"
  | "tooltip"
  | (string & {});

const LAYER_GAP = 10;
const originalZIndex = new WeakMap<HTMLElement, string>();
const baseZIndex = new WeakMap<HTMLElement, number>();

// 当前已打开浮层中的最高 z-index；忽略不可见层和没有内容的 Toast 区域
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
  if (!getConfig().dynamicZIndex) return base;
  const top = currentTopZIndex(exclude);
  return top > 0 ? Math.max(base, top + LAYER_GAP) : base;
}

// 标记任意定位元素参与动态层级；省略 base 时沿用元素首次计算的基础 z-index
export function markLayer(
  el: HTMLElement,
  layer: FloatingLayer,
  base?: number
): number {
  el.dataset.wbLayer = layer;
  if (!originalZIndex.has(el)) {
    originalZIndex.set(el, el.style.zIndex);
  }
  let value = base;
  if (value === undefined) {
    if (baseZIndex.has(el)) {
      value = baseZIndex.get(el) || 0;
    } else {
      const parsed = parseInt(getComputedStyle(el).zIndex, 10);
      value = isFinite(parsed) ? parsed : 0;
      baseZIndex.set(el, value);
    }
  }
  const z = resolveLayerZIndex(value, el);
  el.style.zIndex = String(z);
  return z;
}

// 取消动态层级并恢复元素原始内联 z-index
export function releaseLayer(el: HTMLElement): void {
  if (!el.dataset.wbLayer) return;
  delete el.dataset.wbLayer;
  const original = originalZIndex.get(el);
  if (original !== undefined) {
    el.style.zIndex = original;
  } else {
    el.style.removeProperty("z-index");
  }
  originalZIndex.delete(el);
  baseZIndex.delete(el);
}
