import { escapeAttr } from "./utils";

export interface SwitchOptions {
  disabled?: boolean;
  ariaLabel?: string;
  /** 轨道圆角，可覆盖默认的 9999px */
  radius?: string;
  /** 滑块圆角，可覆盖默认的 9999px */
  thumbRadius?: string;
}

// 通用 switch 开关：返回隐藏 checkbox 与轨道，配合 .switch / .switch-input 样式使用
export function switchHtml(
  id: string,
  checked: boolean,
  options: SwitchOptions = {}
): string {
  const inputAttrs = [
    'id="' + escapeAttr(id) + '"',
    'type="checkbox"',
    'class="switch-input sr-only"'
  ];
  if (checked) inputAttrs.push("checked");
  if (options.disabled) inputAttrs.push("disabled");
  if (options.ariaLabel) {
    inputAttrs.push('aria-label="' + escapeAttr(options.ariaLabel) + '"');
  }

  const styleParts: string[] = [];
  if (options.radius) {
    styleParts.push("--wb-switch-radius:" + escapeAttr(options.radius));
  }
  if (options.thumbRadius) {
    styleParts.push(
      "--wb-switch-thumb-radius:" + escapeAttr(options.thumbRadius)
    );
  }
  const style = styleParts.length
    ? ' style="' + styleParts.join(";") + '"'
    : "";

  return (
    "<input " +
    inputAttrs.join(" ") +
    '><span class="switch' +
    (checked ? " is-on" : "") +
    '" aria-hidden="true"' +
    style +
    "></span>"
  );
}
