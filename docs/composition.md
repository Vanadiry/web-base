# 控件构成

> 本文由AI生成。

`web-base` 的控件按同一思路组合：**表面/样式原语 + 结构/布局 + 行为控制器**。同一个视觉表面可以被多个控件复用，行为则保持独立，不把弹窗、悬浮、焦点管理等能力塞进卡片或按钮里。

```text
Card（表面）
├── 静态卡片：Card + 内容布局
├── 模态弹窗：Card 表面 + Modal 布局 + 遮罩/焦点/层级控制器
├── 浮层 Card：Card 表面 + Floating 定位/关闭控制器
└── 第三方许可弹窗：Modal + Disclosure + 文本卡片 + 滚动区域

Button（操作）
├── 普通按钮：Button + 尺寸/重量变体
├── 图标按钮：Icon Button + 尺寸变体
├── 图片按钮：Button + Square + Overlay
└── 顶栏按钮：Button + Ghost + Topbar 容器

Tooltip（小型信息）
└── Tooltip 内容块 + Floating 悬浮/固定控制器
```

## 组合原则

- **表面与行为分离**：Card 只负责背景、边框、圆角、阴影、文字层级；Modal、浮层 Card 等负责自己的定位、关闭、焦点和层级。
- **样式复用、行为不复用**：弹窗和浮层 Card 复用 `.wb-card` 表面，但不互相共享打开方式；Tooltip 也不借用 Card 表面。
- **修饰类只改一件事**：`.wb-card-bordered` 只加外框，`.wb-card-elevated` 只加阴影，`.wb-card-overlay` 复用浮层表面，`.wb-hover-lift` 与 `.wb-hover-border` 可独立附加。
- **圆角按控件 token**：控件在页面、卡片、弹窗中保持同一组 `--radius-control*` 圆角；`--radius-nested` 只给需要贴合自定义外层的面板使用。
- **项目决定内容**：顶栏、页脚、Card 内容、弹窗 body 都由项目传入，组件只提供结构和交互。

## 总览

| 控件 | 基础表面 / 结构 | 附加能力 | 入口 |
| --- | --- | --- | --- |
| Card | `.wb-card` | 行式/文本/复杂内容、表面修饰、悬浮效果 | `card()`、`cardSection()`、`cardDivider()` |
| Modal | Card 表面 + `.wb-modal` 布局 | 遮罩、动画、焦点限制、Esc/外部关闭、滚动锁定、动态层级 | `showModal()`、`createModal()` |
| 浮层 Card | Card 表面 + `.wb-floating-card` | 点击触发、定位、关闭、无障碍状态 | `bindFloatingCard()` |
| Tooltip | 紧凑 Tooltip 表面 + 内容块 | 悬浮只读、固定可交互、嵌套层级 | `showTooltip()`、`pinTooltip()` |
| Toast | Toast 区域/堆叠/卡片 | 自动关闭、合并计数、进度、状态切换 | `createToast()`、快捷函数 |
| Progress | 浮层遮罩 + 进度卡片 | 独占/半独占、取消、状态与配色 | `createProgressPanel()` |
| Button | `.wb-btn` / `.wb-icon-btn` | 尺寸、重量、方形、遮罩、悬浮效果 | class 组合 |
| Disclosure | `.wb-disclosure-*` | 展开收起、标题链接/动作、`inert` | `disclosureItem()`、`bindDisclosures()` |
| Footer | `.wb-footer*` | 元信息行、链接、回调操作 | `footer()` |
| Topbar | `.wb-topbar*` 壳层与布局原语 | 窄屏菜单、收起/恢复、多实例 | `initTopbarBehavior()`、顶栏控制 API |
| Lightbox | 全屏遮罩 + 图片舞台 + 可选信息面板 | 缩放、拖拽、响应式侧栏/底部信息、关闭、焦点归还 | `showLightbox()` |
| Loading | `#load-bar` | 并发加载计数 | `beginLoading()`、`withLoading()` |

## 基础原语

### Card

Card 是直接实现的表面原语，不包含打开/关闭等行为。

- **表面**：`.wb-card` 提供背景、边框、圆角、阴影和内边距，默认无外框、无阴影、`--radius-card`。
- **表面修饰**：`.wb-card-bordered`、`.wb-card-elevated`、`.wb-card-overlay`，或通过 `card({ bordered, elevated, overlay, radius })` 生成。
- **内容形态**：
  - 行式卡片：`.wb-card-row` + `.wb-card-media` / `.wb-card-main` / `.wb-card-title-row` / `.wb-card-trailing`
  - 文本卡片：`.wb-text-box` + `.wb-text-box-content`
  - 复杂卡片：`.wb-card-content` + `.wb-card-section` + `.wb-card-divider`
- **文字层级**：标题 14px / `--wb-text` / 600；正文与说明 12px / `--wb-sub` / 1.6；区块标题使用 `.wb-card-section-title` 或 `cardSection(..., { title: true })`。
- **可选效果**：`.wb-hover-lift`、`.wb-hover-border` 可独立附加，不改变 Card 作为静态表面的定位。

### Button 与 Icon Button

- **基础**：`.wb-btn` 提供高度、内边距、字重、边框、圆角和状态过渡。
- **尺寸**：`.wb-btn-xs` / `.wb-btn` / `.wb-btn-lg`，对应高度 24 / 32 / 40px，圆角 6 / 8 / 10px。
- **重量**：默认中性填充、`.wb-btn-outline` 描边、`.wb-btn-ghost` 透明、`.wb-btn-primary` 主操作、`.wb-btn-danger` 危险操作、`.wb-btn-danger-outline` 次要危险。
- **形态扩展**：`.wb-btn-underline` 底部选中线、`.wb-btn-square` 方形/圆形媒体按钮、`.wb-overlay` 遮罩层。
- **图标按钮**：`.wb-icon-btn` 复用同一组高度与圆角档位，提供 `.wb-icon-btn-xs` / `.wb-icon-btn-lg`。
- **可附加效果**：`.wb-hover-lift`、`.wb-hover-border`、`.wb-overlay`，彼此独立组合。

### Overlay、Scroll Area 与 Section Title

- **遮罩**：`.wb-overlay` 覆盖在按钮或媒体表面，默认 hover / focus-visible / 激活显示；`.wb-overlay-always` 常驻，`.wb-overlay-bordered` 加内描边。
- **滚动区域**：`.scroll-area` 提供独立纵向滚动和滚动穿透隔离；`.scroll-area-frame` 提供圆角/边框裁剪；`.scroll-area-x` / `.scroll-area-both` 控制方向；`.scroll-area-thin` / `.scroll-area-hidden` 控制滚动条。
- **小标题**：`.wb-section-title` + `.wb-section-bar` + `.wb-section-title-label`，通过 `--wb-section-*` 调整。

## 浮层与弹窗

### Modal

Modal 是“Card 表面 + 弹窗布局 + 浮层行为”的组合。

- **表面**：`.wb-card wb-card-overlay` 提供背景、边框、圆角、阴影和内边距。
- **布局**：`.wb-modal` + `.wb-modal-sm/md/lg` / `.wb-modal-fill`，内部使用 `.wb-modal-content`；标准内容块为 `.wb-modal-header` / `.wb-modal-body` / `.wb-modal-footer` / `.wb-modal-divider`，关闭按钮为 `.modal-close`。
- **圆角覆盖**：`.wb-modal` 通过 `--wb-card-radius: var(--radius-modal)` 把弹窗圆角覆盖为 14px，同时保留 `.wb-concentric` 计算 `--radius-nested` 的能力；内置按钮等控件仍保持自己的尺寸圆角。
- **行为**：`showModal()` / `createModal()` 负责遮罩、打开关闭动画、Esc 与遮罩关闭、焦点限制与归还、`#page-scroll` 滚动锁定、`markLayer()` 动态层级。
- **组合**：`confirmDialog()`、`externalUrlModal()`、`openLicensesModal()` 都是在 Modal 基础上组合按钮、链接行、折叠项和内容块。

### 浮层 Card

浮层 Card 是“Card 表面 + 点击打开的定位浮层”。

- **表面**：`.wb-card wb-card-overlay` + `.wb-floating-card`，复用 Card 的圆角、边框和浮层阴影。
- **内容**：内容放入 `.wb-card-content`，使用 `.wb-card-section` / `.wb-card-section-title` / `.wb-card-divider` 组合。
- **触发**：只能通过 `bindFloatingCard(trigger, { content, placement, align, width, ariaLabel })` 点击打开；不提供悬浮触发。
- **行为**：`src/floating.ts` 统一负责定位与视口翻转、打开/退出动画、点击外部/Esc/关闭按钮关闭、动态层级、触发器 `aria-expanded` / `aria-controls` 以及打开/关闭焦点管理。
- **与 Tooltip 的区别**：浮层 Card 是内容卡片表面，可放交互元素；悬浮小信息继续使用 Tooltip。

### Tooltip

Tooltip 是“紧凑信息表面 + 悬浮/固定控制器”，不复用 Card 表面。

- **表面**：`.wb-tooltip` 保持小字号、紧凑内边距和低对比边缘；固定模式追加 `.wb-tooltip-pinned`。
- **内容**：`tooltipHeader()`、`tooltipTitle()`、`tooltipSubtitle()`、`tooltipBody()`、`tooltipDivider()`、`tooltipLinkRow()` 组合标题、正文、全宽分隔线和链接行。
- **悬浮模式**：`showTooltip()` / `hideTooltip()` 只读、`pointer-events: none`，自动处理视口边界和长内容换行。
- **固定模式**：`pinTooltip()` 受 `tooltip.pinnable` 控制，显示 `.wb-floating-close` 关闭按钮，恢复指针事件与链接交互，支持嵌套固定栈和按层关闭。
- **触发器状态**：打开期间添加 `data-wb-floating-open="true"`（保留 `data-wb-tooltip-pinned` 兼容）并显示主题色轮廓。

### Toast

- **结构**：`.toast-region` 固定区域 + `.toast-stack` 堆叠 + `.toast-card` 单项；单项内部由标题栏、内容区、进度条/倒计时和关闭按钮组合。
- **行为**：`createToast()` 负责自动关闭、时长、合并计数、替换、关闭动画、FLIP 堆叠位移；`showLoading().done()` 切换成功/失败状态。
- **表面**：Toast 使用自己的 `.toast-card` 阴影和语义色，不复用 Card 默认表面；动态层级通过 `markLayer()` 参与。

### Progress

- **结构**：`.progress-overlay` 全屏或顶栏下遮罩 + `.progress-card` 进度卡片 + `.progress-track` / `.progress-fill` + `.progress-cancel`。
- **模式**：`.progress-overlay-exclusive` 独占并 `inert` 背景、限制焦点；`.progress-overlay-topbar` 只遮住顶栏下方，默认以 `#page-scroll` 为 `inert` 目标。
- **行为**：`createProgressPanel()` 负责创建/更新/关闭、状态与配色、取消回调和焦点/滚动管理。

### Lightbox

- **结构**：全屏遮罩 + 图片舞台 + 可选 `.wb-lightbox-info` 信息面板 + `.modal-close` 样式关闭按钮。
- **布局**：宽屏时信息面板从右侧滑入为独立滚动的 `.wb-lightbox-info-scroll`，标题在关闭按钮下方；窄屏时从下方滑入位于图片下方，标题与关闭按钮同行并位于其左侧，正文位于下方行；信息内容超出基准高度后滚动整个灯箱布局，图片随之向上移动。
- **行为**：`showLightbox()` 负责打开/退出动画、滚轮/双指缩放、双击复位、拖拽平移、Esc/遮罩关闭、焦点限制与归还，并通过动态层级参与浮层堆叠。
- **中心点**：图片舞台、图片居中、缩放和拖拽边界均按除去侧栏/底部区域后的图片舞台尺寸计算。

## 内容与布局组件

### Disclosure

- **结构**：`.wb-disclosure-list` + `.wb-disclosure-item` + `.wb-disclosure-head` + `.wb-disclosure-body`；头部包含标题、副标题、说明、标签、可选链接/动作按钮和展开箭头。
- **行为**：`bindDisclosures()` 处理整行点击、按钮和键盘交互；`setDisclosureOpen()` / `toggleDisclosureItem()` 编程控制；展开内容使用 grid 行高过渡，收起时设置 `inert` 与 `aria-hidden`。
- **内容**：展开内容可以是任意 HTML，常见组合是 `wb.card({ text })` 或文本卡片 + 滚动区域。

### KV 展示

- **结构**：`.wb-kv-list` 包裹多个 `.wb-kv-row`，每行由 `.wb-kv-key`（`.wb-kv-label` + `.wb-kv-sub`）和 `.wb-kv-value` 组成
- **样式**：两列布局、左侧标题与 key 说明、右侧等宽值，值自动截断；空值使用 `.wb-kv-empty`；可通过 `--wb-kv-columns` 或 `--wb-kv-key-width` / `--wb-kv-value-width` 自定义宽度，窄屏自动堆叠
- **状态**：行悬浮和聚焦复用 `.wb-hover-highlight` 的 `--wb-active` 背景；圆角、背景和间距沿用通用设计变量

### Footer

- **结构**：语义化 `<footer class="wb-footer">`，内部由 `.wb-footer-title`、`.wb-footer-text`、`.wb-footer-row` / `.wb-footer-separator` / `.wb-footer-link` 组成。
- **行为**：无内置请求或业务逻辑；链接由 `href` 输出，按钮由 `data-footer-action` 传出，项目自行绑定。

### Topbar

- **结构**：`.wb-topbar` / `#topbar` 壳层 + `.wb-topbar-inner` / `.wb-topbar-group` / `.wb-topbar-spacer` / `.wb-topbar-separator` 布局原语；内容由项目配置，按钮复用 `.wb-btn .wb-btn-ghost`。
- **行为**：`initTopbarBehavior()` 负责窄屏菜单、矮屏收起、恢复条、多顶栏独立实例和可选 `mergeCollapsed`；`collapseTopbar()` / `expandTopbar()` / `toggleTopbar()` 等 API 可编程控制。
- **边界**：库不固定顶栏内容，也不自动计算多顶栏总高度；需要时由项目设置 `--topbar-h` 或使用顶栏自身布局。

### 表单输入

- **结构**：`<input class="wb-input">`、`<textarea class="wb-textarea">`、`.wb-select > select`、`.wb-radio` 或 `.wb-checkbox`；输入框尺寸修饰使用 `.wb-input-xs` / `.wb-input-lg`，下拉选单使用 `.wb-select-xs` / `.wb-select-lg`
- **样式**：高度、内边距、圆角、描边和背景沿用控件尺寸与表面变量；`.wb-select` 自动绘制下拉箭头并预留空间；单选与复选框沿用原生控件并通过 `accent-color` 使用主题色
- **状态**：hover 增强描边、disabled 降低透明度、`aria-invalid="true"` 使用危险色描边；复选框支持 `indeterminate`；焦点轮廓沿用全局 `:focus-visible`

### 长按确认

- **结构**：直接绑定到已有按钮或元素，`bindHoldConfirm()` 会自动添加 `.wb-hold-confirm`，不要求额外子元素或包裹结构
- **行为**：`bindHoldConfirm()` 负责短按待确认、长按进度、键盘和指针取消、失焦复位、完成抑制 click 和 `exclusive` 互斥
- **样式**：状态使用 `data-wb-hold-state`，进度由 `.wb-hold-confirm::before` 使用 `--wb-hold-progress` 绘制，填充背景和文字颜色沿用通用设计变量

### Switch 与 Slider

- **Switch**：`.switch` + `.switch-input` + `.switch::after` 轨道/滑块，`switchHtml()` 生成结构，圆角由 `--wb-switch-radius` / `--wb-switch-thumb-radius` 控制。
- **Slider**：原生 `input[type=range]` + `.slider` 样式，`sliderHtml()`、`syncSlider()`、`bindSlider()` 负责填充进度和事件，颜色/轨道/滑块由 `--wb-slider-*` 控制。

### Loading Bar

- **结构**：`#load-bar` 固定顶部细条，`.active` 显示。
- **行为**：`initLoadBar()`、`beginLoading()` / `endLoading()` 并发计数，`withLoading(task)` 包裹 Promise，延迟显示避免闪烁。

## 组合示例

| 组合结果 | 构成 |
| --- | --- |
| 外部链接弹窗 | Modal + `modalLinkRow()` + 按钮 + 复制/打开回调 |
| 第三方许可弹窗 | Modal + `disclosureItem()` + 文本卡片 + `.scroll-area` |
| 顶栏按钮弹层 | Topbar + Button + 浮层 Card（点击打开） |
| 顶栏溢出提示 | Topbar + Tooltip（可固定） |
| 按钮图片遮罩 | Button + `.wb-btn-square` + `.wb-overlay` + `<img>` |
| 卡片列表项 | Card 表面 + `.wb-card-row` + 可选 `.wb-hover-border` |
| 复杂评分卡 | Card + `cardSection(..., { title: true })` + `cardDivider()` |
| 确认弹窗 | Modal + `modalHeader()` + `modalBody()` + `modalFooter()` + 确认/取消按钮 |

控件 API、参数和行为细节见 [组件与模块 API](./components.md)，样式类与变量见 [样式说明](./styles.md) 与 [主题与设计变量](./theme.md)。
