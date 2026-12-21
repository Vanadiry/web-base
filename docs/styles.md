# 样式说明

> 本文由AI生成。

样式入口为 `@vanadiry/web-base/style.css`，由以下部分组成：

- `tokens.css`：默认黑白灰主题、粉色（Pink）和葱绿（Miku Green）主题、`--wb-*` 变量及 Tailwind `@theme` 映射
- `base.css`：页面骨架、焦点环、可选全局选中/光标/滚动条规则
- `components.css`：Toast、弹窗关闭按钮、许可折叠项、加载条、顶栏动效、Switch、进度面板等

## 基础布局

| 选择器 / 变量 | 说明 |
| --- | --- |
| `body.app-shell` | `100dvh` 弹性纵向布局，页面不整体滚动 |
| `body.app-shell > #topbar` / `.wb-topbar` / `[data-wb-topbar]` / `.sticky` | 顶栏不收缩，可重复使用 |
| `#page-scroll` | 占据剩余高度，纵向滚动，横向隐藏 |
| `--safe-top/right/bottom/left` | 安全区变量，默认来自 `env(safe-area-inset-*)` |
| `--topbar-h` | 顶栏高度，默认 `46px` |
| `.wb-topbar-inner` | 顶栏内容布局容器，支持水平溢出滚动 |
| `.wb-topbar-group` | 顶栏内相关元素分组，使用组内间距 |
| `.wb-topbar-spacer` | 自适应间距，占据剩余空间 |
| `.wb-topbar-separator` | 顶栏分组或模块之间的细分隔线 |
| `--wb-topbar-padding-x` / `--wb-topbar-group-gap` / `--wb-topbar-item-gap` | 顶栏左右内边距、组间距、组内间距，默认 `24px` / `12px` / `4px`，窄屏为 `12px` / `8px` / `2px` |

## 全局基础样式开关

可通过 `configure({ style: ... })` 或 `applyStyleConfig()` 控制。默认全部开启（保持完整行为）：

| 配置 | 默认 | 关闭后 | `<html>` 属性 |
| --- | --- | --- | --- |
| `disableSelection` | `true` | 恢复浏览器默认文本选中 | `data-wb-allow-selection` |
| `customCursor` | `true` | 不覆盖光标 | `data-wb-native-cursor` |
| `customScrollbar` | `true` | 使用浏览器原生滚动条 | `data-wb-native-scrollbar` |
| `disableImageDrag` | `true` | 允许图片拖拽/默认选中 | `data-wb-allow-image-drag` |

CSS 使用基于 `html:not([data-wb-...])` 的选择器（全局滚动条规则用 `:where()` 降低优先级，避免覆盖组件自身设置），所以：

- 只引入 CSS 且不调用 `configure()` 时，默认行为仍然生效
- 调用 `configure({ style: { customScrollbar: false } })` 会设置对应属性并关闭规则
- SSR 场景下 `configure()` 不会访问不存在的 `document`，客户端可再次调用 `applyStyleConfig()`

`.select-text` 是显式白名单；输入框、文本域、下拉框始终允许文本选中。`.thin-scroll` 是显式细滚动条类，始终可用；`.scrollbar-hidden` 可隐藏滚动条但保留滚动能力。两者都可独立于全局滚动条开关使用。

内置弹窗、外部链接弹窗、进度面板、图片预览等操作按钮统一使用 `.wb-btn` 高度；图标按钮使用 `.wb-icon-btn`。可通过变量统一覆盖尺寸：

```css
:root {
  --wb-control-height-xs: 1.5rem;
  --wb-control-height: 2rem;
  --wb-control-height-lg: 2.5rem;
  --wb-control-padding-x-xs: 0.5rem;
  --wb-control-padding-x: 0.625rem;
  --wb-control-padding-x-lg: 1.25rem;
  --wb-icon-button-size: 2rem;
}
```

滚动条外观可通过 CSS 变量统一覆盖：

```css
:root {
  --wb-scrollbar-size: 6px;
  --wb-scrollbar-radius: 9999px;
  --wb-scrollbar-track: transparent;
  --wb-scrollbar-thumb: var(--wb-sub-dim);
  --wb-scrollbar-thumb-hover: var(--wb-sub);
}
```

## 通用类名

| 类名 | 说明 |
| --- | --- |
| `.wb-btn` | 通用中性按钮，轻微填充、无默认描边、统一字重 `500`，默认高度 `--wb-control-height`（`2rem`） |
| `.wb-btn-outline` | 轻填充加边界的中性按钮，用于复杂背景或需要明确边界的场景 |
| `.wb-btn-underline` | 无底色、无边框的下划线按钮，选中或激活时显示底部主题色横线 |
| `.wb-btn-xs` | 小按钮，高度 `--wb-control-height-xs`（`1.5rem`），用于多选、重新抽取等紧凑操作 |
| `.wb-btn-lg` | 大按钮，高度 `--wb-control-height-lg`（`2.5rem`），用于结束任务、进度面板中止等主操作 |
| `.wb-btn-square` | 锁定为宽高相等的方形按钮，清空内边距；可配合 `--wb-btn-width`、`--wb-btn-height` 固定尺寸，图片内容使用 `<img>` 支持任意静态或动态图片，铺满并按 `object-fit: cover` 裁切 |
| `.wb-btn-ghost` | 无边框透明按钮，用于顶栏文字导航、工具栏按钮 |
| `.wb-btn-primary` | 主要操作按钮，实心强调色 |
| `.wb-btn-danger` | 危险操作按钮，实心危险色 |
| `.wb-btn-danger-outline` | 危险淡底描边按钮，属于 Soft 重量，适合中止、取消任务 |
| `.wb-icon-btn` | 图标按钮，默认尺寸跟随 `--wb-control-height`（`2rem`） |
| `.wb-icon-btn-xs` / `.wb-icon-btn-lg` | 图标按钮尺寸变体，分别跟随小按钮 / 大按钮高度 |
| `.wb-overlay` | 按钮或媒体表面的遮罩层，默认在悬停、聚焦、激活时显示 |
| `.wb-overlay-always` / `.wb-overlay.is-visible` | 始终显示遮罩 |
| `.wb-overlay-bordered` | 遮罩显示 1px 内描边 |
| `.wb-hover-lift` | 可附加到任意元素的悬浮抬升效果，向上移动 `--wb-hover-lift-distance`（默认 `2px`） |
| `.wb-hover-border` | 独立的悬浮/激活外框效果，可单独或与 `.wb-hover-lift` 组合，按钮和容器都可复用；颜色和宽度通过 `--wb-hover-border-color`、`--wb-hover-border-width` 覆盖 |
| `.select-text` | 允许选中文本，内部链接/按钮保持指针光标 |
| `.wb-tooltip` / `.wb-tooltip-title` / `.wb-tooltip-subtitle` / `.wb-tooltip-body` | Tooltip 基础容器与内容块 |
| `.wb-tooltip-divider` | Tooltip 内横跨左右的全宽分隔线 |
| `.wb-tooltip-link-row` / `.wb-tooltip-link` | Tooltip 内普通展示的链接行，无悬浮交互 |
| `.wb-card-clamp` | 基于 CSS 变量 `--wb-card-lines` 的多行截断 |
| `.wb-floating-card` | 点击打开的浮层 Card 表面，限制视口尺寸并支持内部滚动 |
| `.wb-floating-close` / `.wb-tooltip-close` | 固定浮层与浮层 Card 的关闭按钮，保留旧类名兼容 |
| `[data-wb-floating-open="true"]` | 已打开浮层的触发器状态轮廓，保留 `data-wb-tooltip-pinned` 兼容 |
| `.wb-link-highlight` / `.wb-link-highlight-success` | 链接/命令高亮文本片段，颜色可用 `--wb-link-highlight-color` / `--wb-link-highlight-command-color` 覆盖 |
| `.wb-section-title` / `.wb-section-bar` / `.wb-section-title-label` | 带主题色竖条的小标题，支持 `--wb-section-*` 变量 |
| `.scroll-area` | 独立滚动容器，负责 `min-height: 0`、独立纵向滚动、`overscroll-behavior: contain` |
| `.scroll-area-frame` | 滚动区域外层圆角/边框裁剪容器，避免自定义滚动条盖住右侧圆角 |
| `.scroll-area-x` / `.scroll-area-both` | 横向 / 双向独立滚动容器 |
| `.scroll-area-thin` / `.scroll-area-hidden` | 滚动区域使用细滚动条 / 隐藏滚动条 |
| `.thin-scroll` | 自定义细滚动条，按 `--wb-scrollbar-*` 变量渲染，悬停颜色加深 |
| `.scrollbar-hidden` | 隐藏滚动条但保留滚动能力 |
| `.wb-modal` / `.wb-modal-sm/md/lg` / `.wb-modal-fill` | 标准模态弹窗布局与尺寸，表面由 `.wb-card` 提供 |
| `.wb-modal-header` / `.wb-modal-title` / `.wb-modal-subtitle` | 标准弹窗标题栏，默认无分隔线 |
| `.wb-modal-header-divided` / `.wb-modal-footer-divided` | 可选标题栏底部 / 底部操作区顶部分隔线 |
| `.wb-modal-divider` | 可插入内容块之间的独立分隔线 |
| `.wb-modal-body` / `.wb-modal-footer` | 标准弹窗内容滚动区与底部操作区 |
| `.wb-modal-message` / `.wb-modal-link-row` | 弹窗消息文本与链接行 |
| `.modal-close` | 弹窗关闭按钮，包含图标透明度和浅色反色 |
| `.wb-footer` / `.wb-footer-title` / `.wb-footer-text` | 通用页脚容器、标题和说明文本 |
| `.wb-footer-row` / `.wb-footer-separator` / `.wb-footer-link` | 页脚元信息行、分隔线和文字操作 |
| `.wb-disclosure-list` / `.wb-disclosure-item` / `.wb-disclosure-head` | 通用折叠项列表与头部布局 |
| `.wb-disclosure-title` / `.wb-disclosure-subtitle` / `.wb-disclosure-subline` / `.wb-disclosure-tag` | 折叠项标题、副标题、说明和右侧标签 |
| `.wb-disclosure-toggle` / `.wb-disclosure-chevron` | 展开收起按钮与箭头 |
| `.wb-disclosure-body` / `.wb-disclosure-body-inner` / `.wb-disclosure-body-content` | 折叠内容与展开收起高度动画 |
| `.wb-card` | 通用卡片表面容器，支持 surface / input 等变体 |
| `.wb-card-bordered` | 卡片静态外框预设，仅添加 `--wb-border-subtle` 外框 |
| `.wb-card-elevated` | 卡片浮层阴影预设，仅添加 `--shadow-overlay` |
| `.wb-card-overlay` | 覆盖层卡片表面预设：浮层外框 + 浮层阴影，弹窗和浮层 Card 复用 |
| `.wb-card-row` / `.wb-card-row-content` | 行式卡片布局，可用于搜索结果和列表项 |
| `.wb-card-media` / `.wb-card-main` / `.wb-card-title-row` | 行式卡片媒体、主内容和标题行 |
| `.wb-card-title` / `.wb-card-subtitle` / `.wb-card-detail` / `.wb-card-trailing` | 行式卡片标题、副标题、详情和右侧指标 |
| `.wb-card-content` / `.wb-card-section` / `.wb-card-divider` | 复杂卡片内容容器、内容块和分隔线 |
| `.wb-card-section-title` | 复杂卡片区块标题，14px 主文字色，与正文说明区分 |
| `.wb-card-clamp` | 基于 CSS 变量 `--wb-card-lines` 的多行截断 |
| `.wb-text-box` / `.wb-text-box-content` | 文本卡片和独立滚动文本区域 |
| `.wb-text-highlight` | 文本关键词高亮标记 |
| `.license-item` / `.license-chevron` | 兼容旧许可折叠项类，及折叠箭头旋转 |
| `.toast-region` / `.toast-stack` / `.toast-bar` / `.toast-bar-fill` | Toast 区域、堆叠与进度条 |
| `.switch` / `.switch-input` / `.is-on` | Switch 开关轨道与隐藏 checkbox，配合 `switchHtml()` |
| `.slider` | 原生 range 滑动条，支持 `--wb-slider-*` 变量和填充进度 |
| `.progress-overlay` / `.progress-card` / `.progress-track` / `.progress-fill` / `.progress-cancel` | 进度面板及其语义子类 |
| `.progress-overlay-exclusive` / `.progress-overlay-topbar` | 进度面板两种模式 |
| `.progress-card-wide` | 宽进度卡片 |
| `.progress-tone-progress/success/warning/error` | 进度条状态配色 |
| `#load-bar` / `#load-bar.active` | 顶部加载条 |
| `.nav-menu-open` / `.nav-menu-closing` | 顶栏下拉菜单出现/收起动画 |
| `.header-collapse-btn` / `.header-restore` / `.header-shell.header-collapsed` / `.header-shell.header-animating` | 矮屏顶栏收起与恢复，支持多顶栏独立状态 |
| `.spin` | 旋转加载图标 |
| `.fade-in` | 渐入动画 |

## 设计变量

完整变量定义见 `src/styles/tokens.css`。常用变量：

```css
--wb-bg
--wb-surface
--wb-surface-alt
--wb-surface-raised
--wb-input
--wb-active / --wb-active-raised
--wb-overlay-bg / --wb-overlay-color / --wb-overlay-icon-size / --wb-overlay-border-width / --wb-overlay-border-color
--wb-hover-lift-distance / --wb-hover-border-color / --wb-hover-border-width
--wb-btn-underline-color / --wb-btn-underline-width / --wb-btn-underline-inset
--wb-state-ring / --wb-state-ring-width / --wb-state-ring-offset
--wb-text
--wb-sub
--wb-sub-dim
--wb-bord / --wb-bord-light / --wb-bord-mid / --wb-bord-strong / --wb-bord-xstrong
--wb-divider / --wb-border-subtle / --wb-border-floating / --wb-border-control
--wb-control-bg
--wb-primary / --wb-primary-solid / --wb-primary-bg / --wb-primary-glow
--wb-success / --wb-success-bg
--wb-warning / --wb-warning-bg
--wb-danger / --wb-danger-bg
--wb-toast-progress / --wb-toast-progress-bg
--wb-toast-success / --wb-toast-success-bg
--wb-toast-error / --wb-toast-error-bg
--wb-toast-warning / --wb-toast-warning-bg
--wb-scrim / --wb-scrim-soft
--radius-card / --radius-modal / --radius-control-xs / --radius-control / --radius-control-lg
--radius-chip / --radius-nested-min / --radius-pill
--wb-card-padding / --wb-card-bg
--wb-card-radius / --wb-card-border-width / --wb-card-border-color / --wb-card-shadow
--wb-card-font-size / --wb-card-title-size / --wb-card-line-height
--shadow-overlay
--wb-motion-fast / --wb-motion-base / --wb-motion-slow
--wb-ease-standard / --wb-ease-enter / --wb-ease-exit / --wb-ease-smooth
--wb-scrollbar-size / --wb-scrollbar-radius
--wb-scrollbar-track / --wb-scrollbar-thumb / --wb-scrollbar-thumb-hover
--wb-control-height-xs / --wb-control-height / --wb-control-height-lg
--wb-control-padding-x-xs / --wb-control-padding-x / --wb-control-padding-x-lg
--wb-icon-button-size
--wb-slider-height / --wb-slider-color
--wb-slider-track-height / --wb-slider-track-radius
--wb-slider-thumb-size / --wb-slider-thumb-radius
--wb-slider-fill
--wb-link-highlight-color / --wb-link-highlight-command-color
```

默认主题为黑白灰，`:root` 对应深色中性色，`html.light` 对应浅色中性色；`pink` 和 `miku` 只覆盖强调色相关变量以及对应表面色。

### Tailwind 映射

`tokens.css` 通过 Tailwind v4 `@theme` 映射：

```css
--color-bg: var(--wb-bg);
--color-surface-alt: var(--wb-surface-alt);
--color-text: var(--wb-text);
--color-sub: var(--wb-sub);
--color-primary: var(--wb-primary);
--radius-card: 0.75rem;
--shadow-overlay: 0 25px 50px -12px rgb(0 0 0 / 0.25);
```

如果项目自行使用 Tailwind v4，可在项目主题中参考同样映射，或直接用 `var(--wb-*)` 编写样式。

## 描边与层级

描边按语义分层，避免所有块共用同一根 1px 线：

| 变量 | 默认映射 | 用途 |
| --- | --- | --- |
| `--wb-divider` | `var(--wb-bord-light)` | 列表行、标题栏、底部操作区等分隔线 |
| `--wb-border-subtle` | `var(--wb-bord-mid)` | 可选的低对比容器边缘 |
| `--wb-border-floating` | `var(--wb-bord-mid)` | 弹窗、Tooltip 等浮层边缘 |
| `--wb-border-control` | `var(--wb-bord-strong)` | 明确需要描边的控件，如 `.wb-btn-outline`、危险描边 |
| `--wb-control-bg` | 深色 `rgba(255,255,255,0.08)` / 浅色 `rgba(0,0,0,0.06)` | 中性按钮的轻微填充背景 |

使用原则：

- 内容分组优先用间距、字号和背景色阶区分，不默认四边框
- 分隔线只画在内容之间，不包围整个区块
- 浮层才使用阴影；普通卡片默认不叠加明显边框和阴影，可按需使用 `.wb-card-bordered`、`.wb-card-elevated`、`.wb-card-overlay`
- 卡片表面可通过 `--wb-card-bg`、`--wb-card-radius`、`--wb-card-border-width`、`--wb-card-border-color`、`--wb-card-shadow`、`--wb-card-padding` 局部覆盖
- 中性按钮默认轻微填充，不用描边；需要描边时使用 `.wb-btn-outline`
- 强调色、危险色边框只用于焦点、选中、错误、警告等真实状态

## 嵌套圆角

采用同心圆角（concentric corners）规则：外层圆角为 `R`，内层元素到外层对应边缘的间距为 `p` 时，内外圆角共享同一圆心，内层圆角为：

```text
r = max(最小圆角, R - p)
```

`web-base` 提供：

- `.wb-concentric`：加在卡片/容器上，让内部使用 `--radius-control*` 的控件、行背景、子框自动改为同心圆角
- `--radius-nested`：由容器计算出的嵌套圆角（普通卡片用 `max(--radius-nested-min, --radius-card - --wb-card-padding)`，弹窗用 `--radius-modal` 作为外层圆角）
- `--radius-modal`：弹窗圆角，默认 `0.875rem`（14px）
- `--radius-control-xs` / `--radius-control` / `--radius-control-lg`：独立按钮与控件圆角，默认 `0.375rem`、`0.5rem`、`0.625rem`，分别对应 `6px`、`8px`、`10px`
- `--radius-nested-min`：计算结果过小时的最小圆角兜底，默认 `0.375rem`
- `--wb-card-padding`：容器内边距，默认 `1rem`，参与计算

`.wb-modal` 已自动应用 `.wb-concentric`，所以弹窗内按钮、关闭按钮、链接行、许可悬浮行和正文框会使用基于 `--radius-modal` 的嵌套圆角，而不是和弹窗圆角相同；独立放在页面上的控件仍使用对应控件圆角，按钮按尺寸分为 `--radius-control-xs`、`--radius-control`、`--radius-control-lg`。

自定义卡片可以使用同样的变量组合：

```css
.my-card {
  padding: var(--wb-card-padding);
  border-radius: var(--radius-card);
  --radius-nested: max(
    var(--radius-nested-min),
    calc(var(--radius-card) - var(--wb-card-padding))
  );
}
.my-card .child-panel {
  border-radius: var(--radius-nested);
}
```

## 减少动效

样式和 JS 都会遵守 `prefers-reduced-motion: reduce`：

- 禁用 Toast、进度条、Switch、弹窗、加载条、菜单动画等过渡
- `showModal`、`showLightbox`、`createProgressPanel`、Toast 等通过 `motionDuration()` 缩短或跳过动画
- 顶栏收起/恢复跳过高度动画

## 样式覆盖建议

- 只覆盖需要的 `--wb-*` 变量，不要直接改组件内部 Tailwind 类名
- 自定义组件可复用 `--radius-*`、`--shadow-overlay` 和状态色变量，保持与库一致
- 如果项目有图表库或复杂交互区域，可将 `style.disableSelection`、`style.customCursor`、`style.customScrollbar` 关闭，再按需用 `.select-text` / `.thin-scroll` 局部启用
