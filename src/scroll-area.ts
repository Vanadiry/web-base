export type ScrollAreaAxis = "y" | "x" | "both";

export type ScrollAreaScrollbar = "auto" | "thin" | "hidden";

export interface ScrollAreaOptions {
  /** 滚动方向，默认 y */
  axis?: ScrollAreaAxis;
  /** 滚动条样式，默认 auto（跟随全局设置） */
  scrollbar?: ScrollAreaScrollbar;
  /** 额外附加到容器上的 class */
  className?: string;
}

// 生成独立滚动区域的 class 组合，只负责滚动容器本身
export function scrollAreaClass(options: ScrollAreaOptions = {}): string {
  const classes = ["scroll-area"];
  if (options.axis === "x") classes.push("scroll-area-x");
  else if (options.axis === "both") classes.push("scroll-area-both");
  if (options.scrollbar === "thin") classes.push("scroll-area-thin");
  else if (options.scrollbar === "hidden") classes.push("scroll-area-hidden");
  if (options.className) classes.push(options.className);
  return classes.join(" ");
}

// 创建独立滚动容器；内部内容由调用方自由填充
export function createScrollArea(
  options: ScrollAreaOptions = {}
): HTMLDivElement {
  const el = document.createElement("div");
  el.className = scrollAreaClass(options);
  return el;
}
