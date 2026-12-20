import { escapeAttr } from "./utils";

export interface SliderOptions {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  color?: string;
  trackHeight?: string;
  trackRadius?: string;
  thumbSize?: string;
  thumbRadius?: string;
}

function fillPercent(min: number, max: number, value: number): number {
  if (!(max > min) || !isFinite(value)) return 0;
  return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
}

// 同步 range 滑块的已填充比例，供 .slider 样式使用
export function syncSlider(input: HTMLInputElement): void {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value);
  input.style.setProperty(
    "--wb-slider-fill",
    fillPercent(min, max, value) + "%"
  );
}

// 绑定滑条输入事件：同步填充进度并触发可选回调，返回解绑函数
export function bindSlider(
  input: HTMLInputElement,
  onChange?: (value: number) => void
): () => void {
  const handler = function (): void {
    syncSlider(input);
    if (onChange) onChange(Number(input.value));
  };
  syncSlider(input);
  input.addEventListener("input", handler);
  return function () {
    input.removeEventListener("input", handler);
  };
}

// 生成原生 range 滑动条 HTML
export function sliderHtml(
  id: string,
  value = 0,
  options: SliderOptions = {}
): string {
  const min = options.min === undefined ? 0 : Number(options.min);
  const max = options.max === undefined ? 100 : Number(options.max);
  const step = options.step === undefined ? 1 : Number(options.step);
  const attrs = [
    'id="' + escapeAttr(id) + '"',
    'type="range"',
    'class="slider' +
      (options.className ? " " + escapeAttr(options.className) : "") +
      '"',
    'min="' + escapeAttr(min) + '"',
    'max="' + escapeAttr(max) + '"',
    'step="' + escapeAttr(step) + '"',
    'value="' + escapeAttr(value) + '"'
  ];
  if (options.disabled) attrs.push("disabled");
  if (options.ariaLabel) {
    attrs.push('aria-label="' + escapeAttr(options.ariaLabel) + '"');
  }
  const styleParts: string[] = [];
  const pct = fillPercent(min, max, Number(value));
  styleParts.push("--wb-slider-fill:" + pct + "%");
  if (options.color) {
    styleParts.push("--wb-slider-color:" + escapeAttr(options.color));
  }
  if (options.trackHeight) {
    styleParts.push(
      "--wb-slider-track-height:" + escapeAttr(options.trackHeight)
    );
  }
  if (options.trackRadius) {
    styleParts.push(
      "--wb-slider-track-radius:" + escapeAttr(options.trackRadius)
    );
  }
  if (options.thumbSize) {
    styleParts.push("--wb-slider-thumb-size:" + escapeAttr(options.thumbSize));
  }
  if (options.thumbRadius) {
    styleParts.push(
      "--wb-slider-thumb-radius:" + escapeAttr(options.thumbRadius)
    );
  }
  return "<input " + attrs.join(" ") + ' style="' + styleParts.join(";") + '">';
}
