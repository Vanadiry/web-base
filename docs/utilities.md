# 工具函数

```ts
import {
  escapeHtml,
  escapeAttr,
  prefersReducedMotion,
  motionDuration,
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

## 图标

### `iconSrc(name, fallback?)`

按 `configure().icons` 和 `assetsBase` 解析图标地址；`icons[name]` 优先，否则使用 `fallback`。绝对 URL、站点根路径、协议相对路径和 `data:` 原样返回，其余相对路径拼接 `assetsBase`。

```ts
iconSrc("close", "svg/close.svg");
```
