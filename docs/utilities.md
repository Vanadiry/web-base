# 工具函数

> 本文由AI生成。

```ts
import {
  escapeHtml,
  escapeAttr,
  prefersReducedMotion,
  motionDuration,
  motionEasing,
  copyToClipboard,
  absoluteUrl,
  isAllowedUrl,
  iconSrc
} from "@vanadiry/web-base";
```

## HTML 转义

### `escapeHtml(value)`

把动态内容安全拼进 HTML，转义 `& < > " '`；`null` / `undefined` 返回空字符串。

### `escapeAttr(value)`

属性值转义，只转义 `&` 和 `"`，保留 `<>` 以便承载 `data-tip` 等属性中的 HTML 片段。

## 动效

### `prefersReducedMotion()`

返回系统是否开启减少动效。

### `motionDuration(ms)`

减少动效时返回 `0`，否则返回原毫秒数，适合作为 `setTimeout` 延迟。

```ts
setTimeout(removeOverlay, motionDuration(200));
```

### `motionEasing(name?)`

读取 `--wb-ease-*` 对应的当前缓动曲线，供 Web Animations API 等 JS 动画使用。`name` 支持 `standard`、`enter`、`exit`、`smooth`，默认 `standard`。

```ts
el.animate(frames, { duration: 300, easing: motionEasing("smooth") });
```

## 剪贴板

### `copyToClipboard(text)`

优先使用 `navigator.clipboard.writeText`，不可用时回退到临时 textarea + `execCommand("copy")`。失败返回 rejected Promise，使用 `configure().t("common.copyFailed")` 生成错误。

```ts
try {
  await copyToClipboard("https://example.com");
} catch (err) {
  showError(String(err));
}
```

## URL

### `absoluteUrl(url)`

补全相对路径为绝对 URL；协议相对地址（`//...`）原样返回；解析失败时原样返回。

### `isAllowedUrl(url)`

只允许 `http:` 和 `https:` 协议，阻止 `javascript:`、`data:` 等危险协议。相对路径会按 `location.origin` 解析。

## 浮层层级

```ts
import { markLayer, releaseLayer, resolveLayerZIndex } from "@vanadiry/web-base";
```

- `resolveLayerZIndex(base, exclude?)`：根据当前最高可见浮层计算动态 z-index
- `markLayer(el, layer, base?)`：把任意定位元素标记为动态浮层；省略 `base` 时读取元素当前计算出的 z-index 并缓存
- `releaseLayer(el)`：恢复元素原始内联 z-index，并移除动态浮层标记

```ts
// 自定义 popover 显示时
markLayer(popover, "custom-popover", 120);

// 关闭并销毁时
releaseLayer(popover);
```

注意：

- 仅适用于定位元素或 flex/grid item，`position: static` 元素设置 z-index 无效
- 动态层级不能突破 `transform` / `filter` / `opacity` / `isolation` 形成的 stacking context
- 在元素显示时调用 `markLayer`，不要只在初始化时调用
- 动态层级默认开启；需要退回固定层级时调用 `configure({ dynamicZIndex: false })`

## 图标

### `iconSrc(name, fallback?)`

按 `configure().icons` 和 `assetsBase` 解析图标地址；`icons[name]` 优先，否则使用 `fallback`。绝对 URL、站点根路径、协议相对路径和 `data:` 原样返回，其余相对路径拼接 `assetsBase`。

```ts
iconSrc("close", "svg/close.svg");
```
