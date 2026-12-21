# 配置项

> 本文由AI生成。

通过 `configure(overrides)` 设置项目级配置，通过 `getConfig()` 读取当前配置。

> 注意：每次调用 `configure()` 都会基于默认配置重新合并，而不是在上一份配置上叠加。分多次调用时，未传入的字段会回到默认值。

## 示例

```ts
import { configure } from "@vanadiry/web-base";

configure({
  locale: "zh-CN",
  localeBase: "/locales",
  assetsBase: "/assets",
  icons: {
    close: "/assets/svg/close.svg"
  },
  theme: {
    storageKey: "theme",
    colorStorageKey: "theme_color",
    defaultMode: "auto",
    defaultColor: "default",
    colors: ["default", "pink", "miku"]
  },
  toast: {
    maxVisible: 100,
    defaultDuration: 5000
  },
  style: {
    disableSelection: true,
    customCursor: true,
    customScrollbar: true,
    disableImageDrag: true
  },
  button: {
    autoWidth: false
  },
  tooltip: {
    pinnable: false
  },
  dynamicZIndex: true,
  zIndex: {
    toast: 300,
    progress: 250,
    modal: 400,
    lightbox: 400,
    tooltip: 200
  },
  openUrl(url) {
    window.open(url, "_blank", "noopener");
  },
  t(key, params) {
    return key;
  }
});
```

## 顶层配置

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `locale` | `string` | `"zh-CN"` | 默认语言代码 |
| `localeBase` | `string` | `"/locales"` | 语言 JSON 文件所在目录 |
| `assetsBase` | `string` | `"/assets"` | 图标、许可等资源的基础目录 |
| `icons` | `Record<string, string>` | `{}` | 图标名到路径/绝对 URL/data URL 的映射 |
| `theme` | `ThemeConfig` | 见下 | 主题模式和主题色配置 |
| `toast` | `ToastConfig` | 见下 | Toast 显示数量与默认时长 |
| `style` | `StyleConfig` | 见下 | 全局基础样式开关 |
| `button` | `ButtonConfig` | 见下 | 按钮临时文案变化时的宽度行为 |
| `tooltip` | `TooltipConfig` | 见下 | Tooltip 是否允许固定 |
| `dynamicZIndex` | `boolean` | `true` | 是否启用浮层动态层级；关闭后所有浮层直接使用 `zIndex` 基础值 |
| `zIndex` | `ZIndexConfig` | 见下 | 各浮层的默认层级 |
| `openUrl` | `(url: string) => void` | `window.open(..., "_blank", "noopener")` | 外部链接打开方式 |
| `t` | `(key, params?) => string` | 返回 key | 未加载语言包时的回退翻译函数 |

## `theme`

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `storageKey` | `string` | `"theme"` | 深浅色模式 localStorage key |
| `colorStorageKey` | `string` | `"theme_color"` | 主题色 localStorage key |
| `defaultMode` | `"auto" \| "dark" \| "light"` | `"auto"` | 默认模式 |
| `defaultColor` | `string` | `"default"` | 默认主题色 |
| `colors` | `string[]` | `["default", "pink", "miku"]` | 允许切换的主题色列表 |

详见 [主题与设计变量](./theme.md)。

## `toast`

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `maxVisible` | `number` | `100` | 同时保留的最大 Toast 数量；超出时关闭最早的 Toast；`0` 或负数表示不限制 |
| `defaultDuration` | `number` | `5000` | 未传 `duration` 时的自动关闭时长，单位毫秒 |

## `style`

控制 `base.css` 中的全局行为。`configure()` 会自动同步到 `<html>` 的属性；SSR 或手动修改后可调用 `applyStyleConfig()`。

| 字段 | 类型 | 默认值 | 关闭后的效果 | 对应 `<html>` 属性 |
| --- | --- | --- | --- | --- |
| `disableSelection` | `boolean` | `true` | 恢复浏览器默认文本选中 | `data-wb-allow-selection` |
| `customCursor` | `boolean` | `true` | 不应用全局光标规则 | `data-wb-native-cursor` |
| `customScrollbar` | `boolean` | `true` | 不应用全局细滚动条 | `data-wb-native-scrollbar` |
| `disableImageDrag` | `boolean` | `true` | 允许图片拖拽与默认选中 | `data-wb-allow-image-drag` |

```ts
import { applyStyleConfig, getConfig } from "@vanadiry/web-base";

applyStyleConfig({
  disableSelection: false,
  customCursor: false,
  customScrollbar: false,
  disableImageDrag: false
});

// 或重新应用当前配置
applyStyleConfig(getConfig().style);
```

`.thin-scroll` 是显式类，始终可用，不受 `customScrollbar` 影响。

## `button`

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `autoWidth` | `boolean` | `false` | 按钮临时文案变化时是否允许自动改变宽度；关闭时保持原最小宽度，避免文案变短后按钮收缩 |

```ts
configure({
  button: {
    autoWidth: true
  }
});
```

单个按钮可用 `data-auto-width` 覆盖全局设置，例如 `<button class="wb-btn" data-auto-width>` 允许自适应；`data-auto-width="false"` 可显式关闭。

## `tooltip`

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `pinnable` | `boolean` | `false` | 是否允许 Tooltip 通过 `pinTooltip()` 固定为可交互浮层；关闭时只能悬浮查看 |

```ts
configure({
  tooltip: {
    pinnable: true
  }
});
```

允许固定后，固定状态右上角显示关闭按钮，点击外部或按 Esc 也会关闭；Tooltip 内部按钮仍可交互，并可继续触发其他 Tooltip。未固定时 Tooltip 保持 `pointer-events: none`，内容只用于查看。

## `zIndex`

| 字段 | 默认值 | 使用位置 |
| --- | --- | --- |
| `toast` | `300` | Toast 区域 |
| `progress` | `250` | 进度面板 |
| `modal` | `400` | 通用弹窗、确认弹窗、许可弹窗、外部链接弹窗 |
| `lightbox` | `400` | 图片预览 |
| `tooltip` | `200` | 悬浮提示 |

以上为基础层级。`dynamicZIndex` 默认开启，实际打开浮层时会动态叠加：新浮层至少高于当前最高可见浮层 10 个层级，因此弹窗内触发的 Tooltip / Toast 会自动显示在弹窗之上。

当动态层级出现意外行为时，可关闭：

```ts
configure({ dynamicZIndex: false });
```

关闭后（包括省略 `base` 的 `markLayer`）一律使用基础层级，不再扫描页面上的其他浮层。切换配置只影响之后新打开或重新标记的元素。

## 图标路径解析

`iconSrc(name, fallback?)` 按以下规则解析：

1. `config.icons[name]` 优先，否则使用 `fallback`
2. 若路径以 `http://`、`https://`、`//`、`/` 或 `data:` 开头，原样返回
3. 否则拼接为 `${assetsBase}/${path}`

```ts
import { iconSrc } from "@vanadiry/web-base";

iconSrc("close", "svg/close.svg");
```
