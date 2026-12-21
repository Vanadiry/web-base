# 主题与设计变量

> 本文由AI生成。

默认主题为简洁的黑白灰，不内置品牌色倾向。主题由两部分组成：

- **模式**：`auto` / `dark` / `light`，通过 `<html class="light">` 控制浅色变量
- **主题色**：`default` / `pink` / `miku`，通过 `<html data-theme-color="...">` 控制配色

内置主题色：

| 配置值 | 名称 | 说明 |
| --- | --- | --- |
| `default` | 默认 | 黑白灰，无品牌色倾向 |
| `pink` | 粉色 / Pink | 粉色强调色主题 |
| `miku` | 葱绿 / Miku Green | 葱绿色强调色主题 |

## API

```ts
import {
  initTheme,
  setThemePreference,
  getThemePreference,
  setThemeColorPreference,
  getThemeColorPreference,
  disposeTheme
} from "@vanadiry/web-base";

initTheme();

setThemePreference("dark"); // "auto" | "dark" | "light"
setThemePreference("light", false); // 不写入 localStorage

setThemeColorPreference("pink");
setThemeColorPreference("pink", false); // 不持久化

getThemePreference(); // ThemeMode
getThemeColorPreference(); // string

disposeTheme(); // 移除系统主题监听
```

行为说明：

- `initTheme()` 从 localStorage 读取模式和主题色，没有则使用 `theme.defaultMode` / `theme.defaultColor`
- 模式为 `auto` 时监听系统 `prefers-color-scheme`
- 主题色必须在 `theme.colors` 列表中，否则回退到 `defaultColor`
- 持久化异常（如隐私模式）会被忽略，不影响切换
- 组件卸载或热更新时可调用 `disposeTheme()` 清理监听

## CSS 变量

主题变量定义在 `src/styles/tokens.css`，命名统一为 `--wb-*`：

- 背景与表面：`--wb-bg`、`--wb-surface`、`--wb-surface-alt`、`--wb-surface-raised`、`--wb-input`、`--wb-active`、`--wb-active-raised`（顶栏等 raised 表面上按钮的悬停/选中背景）
- 文字：`--wb-text`、`--wb-sub`、`--wb-sub-dim`
- 边框：`--wb-bord`、`--wb-bord-light`、`--wb-bord-mid`、`--wb-bord-strong`、`--wb-bord-xstrong`
- 语义描边：`--wb-divider`、`--wb-border-subtle`、`--wb-border-floating`、`--wb-border-control`、`--wb-control-bg`
- 强调色：`--wb-primary`、`--wb-primary-solid`、`--wb-primary-contrast`、`--wb-primary-bg`、`--wb-primary-glow`（`--wb-primary-contrast` 是实心主要按钮上的文字颜色：深色默认主题使用深色文字，其余主题使用白色文字）
- 状态色：`--wb-success`、`--wb-success-bg`、`--wb-warning`、`--wb-warning-bg`、`--wb-danger`、`--wb-danger-bg`（`--wb-danger` 会随主题色调整：默认红色、粉色偏玫红、葱绿偏珊瑚红；`--wb-toast-error` 复用 `--wb-danger`）
- Toast 状态色：`--wb-toast-progress`、`--wb-toast-progress-bg`、`--wb-toast-success`、`--wb-toast-success-bg`、`--wb-toast-error`、`--wb-toast-error-bg`、`--wb-toast-warning`、`--wb-toast-warning-bg`
- 遮罩：`--wb-scrim`、`--wb-scrim-soft`
- 圆角与阴影：`--radius-card`、`--radius-modal`、`--radius-control-xs`、`--radius-control`、`--radius-control-lg`、`--radius-chip`、`--radius-nested`、`--radius-nested-min`、`--radius-pill`、`--shadow-overlay`
- 卡片表面：`--wb-card-padding`、`--wb-card-radius`、`--wb-card-border-width`、`--wb-card-border-color`、`--wb-card-bg`、`--wb-card-shadow`
- 卡片文字：`--wb-card-font-size`、`--wb-card-title-size`、`--wb-card-line-height`
- 遮罩与悬浮：`--wb-overlay-bg`、`--wb-overlay-color`、`--wb-overlay-icon-size`、`--wb-overlay-border-width`、`--wb-overlay-border-color`、`--wb-hover-lift-distance`、`--wb-hover-border-color`、`--wb-hover-border-width`
- 按钮：`--wb-btn-underline-color`、`--wb-btn-underline-width`、`--wb-btn-underline-inset`
- 状态轮廓：`--wb-state-ring`、`--wb-state-ring-width`、`--wb-state-ring-offset`
- 动效：`--wb-motion-fast`（`120ms`）、`--wb-motion-base`（`200ms`）、`--wb-motion-slow`（`300ms`）、`--wb-ease-standard`、`--wb-ease-enter`、`--wb-ease-exit`、`--wb-ease-smooth`
- 控件尺寸：`--wb-control-height-xs`、`--wb-control-height`、`--wb-control-height-lg`、`--wb-control-padding-x-xs`、`--wb-control-padding-x`、`--wb-control-padding-x-lg`、`--wb-icon-button-size`（默认跟随 `--wb-control-height`）
- 滚动条：`--wb-scrollbar-size`、`--wb-scrollbar-radius`、`--wb-scrollbar-track`、`--wb-scrollbar-thumb`、`--wb-scrollbar-thumb-hover`
- 顶栏：`--topbar-h`、`--wb-topbar-padding-x`、`--wb-topbar-group-gap`、`--wb-topbar-item-gap`、`--safe-top/right/bottom/left`
- 滑动条：`--wb-slider-height`、`--wb-slider-track-height`、`--wb-slider-track-radius`、`--wb-slider-thumb-size`、`--wb-slider-thumb-radius`、`--wb-slider-color`、`--wb-slider-fill`
- 链接高亮：`--wb-link-highlight-color`、`--wb-link-highlight-command-color`
- 响应式断点：`--breakpoint-md: 800px`

`tokens.css` 同时通过 Tailwind `@theme` 将变量映射为 `--color-*`，例如 `--color-bg: var(--wb-bg)`，因此可以使用 `bg-bg`、`bg-surface-alt`、`text-text`、`text-sub`、`border-bord`、`text-primary` 等工具类。

## 自定义主题

项目可在自己的 CSS 中覆盖变量：

```css
:root {
  --wb-primary: #7c3aed;
  --wb-primary-solid: #7c3aed;
}

html.light {
  --wb-primary: #7c3aed;
}
```

对于主题色，可在 `configure()` 的 `theme.colors` 中注册，并添加对应 CSS：

```css
:root[data-theme-color="custom"] {
  --wb-primary: #7c3aed;
  --wb-primary-solid: #7c3aed;
  --wb-primary-bg: #2e2440;
  --wb-primary-glow: rgba(124, 58, 237, 0.4);
}
```

如需自定义完整表面色和浅色版，可参考 `tokens.css` 中 `pink` 和 `miku` 的写法。
