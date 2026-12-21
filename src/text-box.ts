import { escapeAttr } from "./utils";

export interface TextBoxOptions {
  /** 附加到外层的 class */
  className?: string;
  /** 文本区域最大高度，默认 12rem */
  maxHeight?: string;
  /** 滚动条样式，默认 thin */
  scrollbar?: "auto" | "thin" | "hidden";
}

// 生成带独立滚动和文本样式的卡片文本框，内容按 HTML 插入
export function textBox(content: string, options: TextBoxOptions = {}): string {
  const outerClasses = ["wb-card", "wb-text-box"];
  if (options.className) outerClasses.push(options.className);
  const innerClasses = ["wb-text-box-content", "scroll-area", "select-text"];
  if (options.scrollbar === "hidden") {
    innerClasses.push("scroll-area-hidden");
  } else if (options.scrollbar !== "auto") {
    innerClasses.push("scroll-area-thin");
  }
  const style = options.maxHeight
    ? ' style="--wb-text-box-max-height:' + escapeAttr(options.maxHeight) + '"'
    : "";
  return (
    '<div class="' +
    escapeAttr(outerClasses.join(" ")) +
    '"><div class="' +
    escapeAttr(innerClasses.join(" ")) +
    '"' +
    style +
    ">" +
    content +
    "</div></div>"
  );
}
