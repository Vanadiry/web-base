import { card } from "./card";

export interface TextBoxOptions {
  /** 附加到外层的 class */
  className?: string;
  /** 文本区域最大高度，默认 12rem */
  maxHeight?: string;
  /** 滚动条样式，默认 thin */
  scrollbar?: "auto" | "thin" | "hidden";
}

// 生成文本卡片，内容按 HTML 插入；等价于只有 textHtml 的 card
export function textBox(content: string, options: TextBoxOptions = {}): string {
  return card({
    textHtml: content,
    maxHeight: options.maxHeight,
    scrollbar: options.scrollbar,
    className: options.className
  });
}
