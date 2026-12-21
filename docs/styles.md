# 样式说明

> 本文由AI生成。

样式入口为 `@vanadiry/web-base/style.css`，由以下部分组成：

- `tokens.css`：默认黑白灰主题、粉色（Pink）和葱绿（Miku Green）主题、`--wb-*` 变量及 Tailwind `@theme` 映射
- `base.css`：页面骨架、焦点环、可选全局选中/光标/滚动条规则
- `components.css`：通用组件、控件表面、浮层、布局原语与响应式样式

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

`configure({ style: ... })`、`applyStyleConfig()` 与 `<html>` 属性映射见 [配置项 § style](./config.md#style)。

样式侧约定：

- 只引入 CSS 且不调用 `configure()` 时，默认全局行为仍然生效
- `.select-text` 是显式文本选中白名单；输入框、文本域、下拉框始终允许选中
- `.thin-scroll` 是显式细滚动条类，始终可用；`.scrollbar-hidden` 隐藏滚动条但保留滚动能力
- `.scroll-area` 负责组件内部的独立滚动，页面骨架滚动由 `#page-scroll` 负责

## 通用类名

| 类名 | 说明 |
| --- | --- |
| `.wb-input` / `.wb-textarea` | 文本输入框与多行文本框，沿用控件高度、圆角、`--wb-input` 背景和 `--wb-border-control` 描边 |
| `.wb-select` | 原生 `select` 外层容器，内置下拉箭头并自动预留右侧空间 |
| `.wb-input-xs` / `.wb-input-lg` | 输入框小号 / 大号尺寸修饰，字号与内边距随尺寸档位变化 |
| `.wb-select-xs` / `.wb-select-lg` | 下拉选单小号 / 大号尺寸修饰 |
| `.wb-radio` / `.wb-checkbox` | 系统原生单选框与复选框，通过 `accent-color` 跟随主题色 |
| `.wb-hold-confirm` | 长按确认附加类，由 `bindHoldConfirm()` 自动添加；`::before` 负责进度填充，`data-wb-hold-state` 输出状态 |
| `.wb-kv-list` / `.wb-kv-row` | KV 信息列表与行布局，左侧标签、右侧值，悬浮复用 `.wb-hover-highlight` 的 `--wb-active` 背景 |
| `.wb-kv-key` / `.wb-kv-label` / `.wb-kv-sub` | KV 左侧标签区、主标签和辅助说明 |
| `.wb-kv-value` / `.wb-kv-empty` | KV 右侧等宽值文本与空值占位 |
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
| `.wb-hover-highlight` | 独立的悬浮/聚焦背景高亮效果，背景使用 `--wb-active`，可用于列表行或任意容器 |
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
| `.wb-lightbox` / `.wb-lightbox-layout` / `.wb-lightbox-stage` | 图片预览根遮罩、响应式布局与图片舞台 |
| `.wb-lightbox-media` / `.wb-lightbox-image` | 图片容器与预览图片，限制在图片舞台内并支持缩放 |
| `.wb-lightbox-info` / `.wb-lightbox-info-scroll` / `.wb-lightbox-info-content` | 预览信息面板：宽屏右侧独立滚动，窄屏位于底部随整体滚动 |
| `.wb-lightbox-title` / `.wb-lightbox-info-body` | 信息面板标题与正文容器，标题位置随宽窄屏切换 |
| `.wb-lightbox-close` | 预览右上角关闭按钮，复用 `.modal-close` 风格 |
| `--wb-lightbox-sidebar-width` / `--wb-lightbox-mobile-info-height` | 宽屏侧栏宽度（默认 `360px`）/ 窄屏底部信息基准高度（默认 `8.5rem`） |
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
| `.wb-card` | 通用卡片表面容器，可组合行式、文本、复杂内容和表面修饰 |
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

完整变量分组、主题覆盖和 Tailwind `@theme` 映射见 [主题与设计变量](./theme.md)。`components.css` 只消费 `--wb-*` 与 `--radius-*` 变量，不重复定义主题色值。

## 描边、层级与圆角

描边语义、层级和圆角体系见 [设计与视觉规范](./design.md#描边与层级) 与 [圆角体系](./design.md#圆角体系)。

- 控件圆角使用 `--radius-control-xs` / `--radius-control` / `--radius-control-lg`，在页面、卡片和弹窗中保持一致
- `.wb-card` 使用 `--wb-card-radius`（默认 `--radius-card`）；`.wb-modal` 通过它覆盖为 `--radius-modal`
- `.wb-concentric` 只计算 `--radius-nested` 供自定义嵌套面板使用，不覆盖内置控件圆角

自定义嵌套面板示例：

```css
.my-card {
  padding: var(--wb-card-padding);
  border-radius: var(--wb-card-radius, var(--radius-card));
  --wb-concentric-outer-radius: var(--wb-card-radius, var(--radius-card));
  --radius-nested: max(
    var(--radius-nested-min),
    calc(var(--wb-concentric-outer-radius) - var(--wb-card-padding))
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
