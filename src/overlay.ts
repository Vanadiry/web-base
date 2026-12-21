import { iconSrc } from "./icons";
import { escapeAttr } from "./utils";

export interface ButtonOverlayOptions {
  /** 图标名称，通过 configure().icons 解析 */
  iconName?: string;
  /** iconName 未配置时使用的回退路径 */
  iconFallback?: string;
  /** 自定义遮罩内容 HTML，优先级高于 iconName */
  html?: string;
  /** 是否始终显示，默认只在悬停、聚焦或激活状态显示 */
  always?: boolean;
  /** 是否显示内描边，默认关闭 */
  border?: boolean;
  /** 附加 class */
  className?: string;
}

// 生成按钮或媒体表面的遮罩层，遮罩不拦截点击
export function buttonOverlay(options: ButtonOverlayOptions = {}): string {
  let content = "";
  if (options.html !== undefined) {
    content = options.html;
  } else if (options.iconName) {
    content =
      '<img src="' +
      escapeAttr(iconSrc(options.iconName, options.iconFallback)) +
      '" alt="" draggable="false">';
  }
  const classes = ["wb-overlay"];
  if (options.always) classes.push("wb-overlay-always");
  if (options.border) classes.push("wb-overlay-bordered");
  if (options.className) classes.push(options.className);
  return (
    '<span class="' +
    escapeAttr(classes.join(" ")) +
    '" aria-hidden="true">' +
    content +
    "</span>"
  );
}
