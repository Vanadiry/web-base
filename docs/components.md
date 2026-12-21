# 组件与模块 API

> 本文由AI生成。

所有模块都从包入口导出。控件由哪些表面、结构和行为组合而成，见 [控件构成](./composition.md)；视觉规范见 [设计与视觉规范](./design.md)。

```ts
import { showModal, confirmDialog, showSuccess, createProgressPanel } from "@vanadiry/web-base";
```

## Modal

```ts
import {
  showModal,
  closeModal,
  confirmDialog,
  confirmAction,
  lockScroll,
  unlockScroll,
  modalFocusables
} from "@vanadiry/web-base";
```

### 弹窗结构与尺寸

弹窗分为三层：

1. **壳层**：`showModal` / `createModal` 负责遮罩、动画、焦点限制、Esc/遮罩关闭、滚动锁定
2. **内容块**：`modalHeader`、`modalBody`、`modalFooter`、`modalCloseButton` 负责标准布局，内部内容完全自由
3. **常用组合**：`confirmDialog`、`externalUrlModal`、`openLicensesModal` 由基础块合成

尺寸：

- `sm`：约 440px，确认弹窗
- `md`：约 520px，默认内容/表单/外部链接弹窗
- `lg`：约 800px，宽列表、编辑类弹窗
- 所有尺寸最大高度 `85vh`；`fill: true` 时固定为 `85vh` 并让 body 内部滚动

#### `createModal(options)`

按标准结构组合弹窗，返回遮罩 DOM 元素：

```ts
const modal = createModal({
  title: "编辑条目",
  subtitle: "可选副标题",
  size: "md", // "sm" | "md" | "lg"
  body: modalBody("任意内容"),
  footer: '<button type="button" class="wb-btn wb-btn-primary flex-1" data-modal-close>完成</button>',
  close: true
});
```

`ModalContentOptions`：

- `title?` / `subtitle?`：标题与副标题（纯文本，自动转义）
- `body?`：内容 HTML 或内容块组合结果
- `footer?`：底部操作 HTML
- `size?`：`"sm" | "md" | "lg"`
- `fill?`：固定 85vh 填充高度
- `close?`：是否显示右上角叉号，默认 `true`
- `ariaLabel?`：无标题时的无障碍标签
- `headerDivider?` / `footerDivider?`：是否显示标题栏底部 / 底部操作区顶部分隔线，默认均为 `false`

弹窗对话框组合 `.wb-card wb-card-overlay wb-modal wb-concentric`：Card 提供背景、边框、圆角、阴影和内边距；`.wb-modal` 负责尺寸、布局、内容滚动结构，并将 `--wb-card-radius` 覆盖为 `--radius-modal`（默认 `0.875rem`）。内置按钮、关闭按钮、链接行和正文框保持各自的 `--radius-control*` 圆角；`--radius-nested` 仅用于自定义嵌套面板。完整构成见 [控件构成 § Modal](./composition.md#modal)。

分隔线默认不显示。可以按需开关，也可以把分隔线当成独立内容块插入：

```ts
const html =
  modalHeader({ title: "标题", divider: true }) +
  modalBody(
    "<div>第一段</div>" +
      modalDivider() +
      "<div>第二段</div>"
  ) +
  modalFooter(actions, { divider: true });
```

#### 内容块

```ts
import {
  modalHeader,
  modalBody,
  modalFooter,
  modalDivider,
  modalCloseButton
} from "@vanadiry/web-base";

const html =
  modalHeader({
    title: "标题",
    subtitle: "副标题",
    closeLabel: "关闭"
  }) +
  modalBody('<div>任意内容</div>') +
  modalFooter(
    '<button type="button" class="wb-btn flex-1" data-modal-close>取消</button>' +
      '<button type="button" class="wb-btn wb-btn-primary flex-1">确定</button>'
  );
```

- `modalHeader(options)`：标题栏 + 可选副标题 + 叉号，`divider: true` 时显示底部分隔线
- `modalBody(content, { scroll? })`：内容区，默认带细滚动条；`scroll: false` 时不内部滚动
- `modalFooter(actions, { divider? })`：底部操作区，`divider: true` 时显示顶部分隔线
- `modalDivider()`：独立分隔线元素，可插入任意内容块之间
- `modalCloseButton(label?)`：叉号按钮，带 `data-modal-close`，点击自动关闭所在弹窗
- 链接行可在 `links` 模块使用 `modalLinkRow(url)` 组合

#### `showModal(html, opts?)` / `showModal(html, wide?, opts?)`

创建自定义弹窗，返回遮罩元素。适合直接传原始内容或自己组合内容块。

```ts
// 新写法
const modal = showModal('<div class="wb-modal-layout">...</div>', {
  size: "md",
  fill: false
});

// 兼容旧写法
const wideModal = showModal("<div>内容</div>", true, { fill: false });
```

- `opts.size`：`"sm" | "md" | "lg"`
- `opts.fill`：固定 85vh 填充高度
- `wide: true` 等价于 `size: "lg"`
- 支持点击遮罩关闭（按下和松开都落在遮罩上才触发，避免拖选误关）
- 支持 `Esc` 关闭
- 自动锁定 `#page-scroll` 滚动
- 焦点限制在弹窗内，关闭后归还焦点
- 内容中的 `[data-modal-close]` 点击会自动关闭弹窗
- 关闭带 200ms 淡出，减少动效时立即关闭

### `closeModal(el)`

关闭指定弹窗，重复调用安全。

### `confirmDialog(msg, cb, opts?)` / `confirmAction(...)`

确认弹窗，由 `createModal({ size: "sm" })` 组合标题、消息和底部确认/取消按钮。点击确认按钮后自动关闭并执行 `cb`。

```ts
confirmDialog("确定要删除吗？", () => removeItem(), {
  title: "删除",
  okText: "删除",
  danger: true
});
```

`opts`：

- `title?: string`：标题
- `okText?: string`：确认按钮文字，默认 `common.confirm`
- `danger?: boolean`：使用危险色确认按钮

### 其他导出

- `lockScroll()` / `unlockScroll()`：引用计数式锁定 `#page-scroll` 滚动
- `modalFocusables(root)`：获取容器内可聚焦且可见的元素列表

## Toast

```ts
import {
  createToast,
  showError,
  showWarn,
  showInfo,
  showSuccess,
  showLoading
} from "@vanadiry/web-base";
```

### 快捷函数

| 函数 | 标题 key | 默认时长 | 行为 |
| --- | --- | --- | --- |
| `showError(msg)` | `common.error` | 常驻（`0`） | `replace: false`、`merge: true` |
| `showWarn(msg)` | `common.warning` | 8 秒 | `replace: false`、`merge: true` |
| `showInfo(msg)` | `common.info` | 5 秒 | `replace: false` |
| `showSuccess(msg)` | `common.success` | 5 秒 | 默认替换当前 Toast |
| `showLoading(title?, body?)` | `common.loading` | 常驻（`0`） | 适合再调用 `done()` |

### `createToast(options)`

```ts
const toast = createToast({
  title: "同步中",
  body: "正在处理数据…",
  titleClass: "bg-toast-progress",
  bodyClass: "bg-toast-progress/80",
  duration: 0,
  replace: false,
  closable: true,
  merge: false
});
```

`ToastOptions`：

- `title: string`：标题
- `body?: string`：内容，支持 HTML
- `titleClass?: string`：标题栏背景，默认 `bg-toast-progress`
- `bodyClass?: string`：内容区背景，默认 `bg-toast-progress/80`
- `duration?: number`：自动关闭秒数，`0` 常驻；默认使用 `toast.defaultDuration / 1000`
- `replace?: boolean`：默认 `true`，创建时关闭当前 Toast
- `closable?: boolean`：默认 `true`，是否显示关闭按钮
- `merge?: boolean`：相同标题/内容/样式的 Toast 合并计数

同时显示的 Toast 数量受 `toast.maxVisible` 限制；超出时关闭最早的 Toast。

### `ToastHandle`

```ts
toast.update({ title: "新标题", body: "新内容" });
toast.setProgress(35, 100); // 进度条
toast.startCountdown(5, () => console.log("done"));
toast.setAutoClose(10); // 0 表示取消自动关闭
toast.setVisible(false); // 暂停/继续倒计时
toast.addClose(); // 动态添加关闭按钮
toast.done("导入完成", "success", 4, "成功");
toast.close();
toast.closed();
```

- `setProgress(done, total?)`：进度模式，支持百分比或 `done / total`
- `startCountdown(secs, onDone?)`：倒计时进度条，结束时自动关闭并执行回调
- `setAutoClose(secs)`：动态修改自动关闭时间
- `setVisible(visible)`：暂停/恢复倒计时（滚动到不可见或页面隐藏时自动刷新）
- `done(body?, level?, ttl?, title?)`：把 loading Toast 切换为结果状态
  - `level`：`ok` / `success` / `warn` / `warning` / `err` / `error` / `info` / `progress`
  - 传布尔值：`true` 等价 `error`，`false` 等价 `ok`
  - 可用名称或默认标题 key；`ttl` 为自动关闭秒数，未传时按状态默认
  - 若原 Toast 已关闭，会新建对应状态的 Toast
- `bump()`：手动触发合并计数 +1
- `el` / `key`：DOM 元素与合并 key

Toast 支持悬浮/聚焦暂停倒计时、页面隐藏暂停、多条堆叠、内部滚动、成功 Toast 点击关闭、减少动效。

## 链接与外部链接弹窗

```ts
import {
  copyButton,
  highlightLinkHost,
  modalLinkRow,
  externalUrlModal,
  openExternalUrl
} from "@vanadiry/web-base";
```

- `copyButton(btn, text?)`：复制到剪贴板，按钮文字短暂显示 `common.copied` / `common.copyFailed`；`text` 未传时读取 `btn.dataset.url`。默认锁定原最小宽度避免按钮收缩，`configure({ button: { autoWidth: true } })` 或 `data-auto-width` 可允许宽度随文案变化
- `highlightLink(text, options?)`：返回带高亮片段的转义 HTML
- `highlightLinkHost(text)`：仅高亮 URL 主机名（兼容旧调用）
- `modalLinkRow(url, options?)`：返回标准弹窗链接行 HTML，可直接放入 `modalBody`
- `externalUrlModal(url, { text? })`：创建外部链接弹窗，显示复制和打开按钮；只允许 http/https
- `openExternalUrl(url)`：调用 `externalUrlModal`，提示文案使用 `links.hint`
- 打开行为使用 `configure().openUrl`

### 链接高亮

```ts
import { highlightLink } from "@vanadiry/web-base";

highlightLink("https://example.com/a/b/file.zip?x=1#y");
// 高亮 example.com 和 file.zip

highlightLink("https://example.com/a/b/file.zip", { hostOnly: true });
// 只高亮 example.com

highlightLink("npm install foo", {
  kind: "command",
  tone: "success"
});
// 高亮首个单词 npm

highlightLink("/path/to/file.zip", { kind: "path" });
// 高亮文件名 file.zip
```

`LinkHighlightOptions`：

- `kind?: "url" | "command" | "path"`：默认 `url`
  - `url`：高亮域名和路径最后一段文件名，忽略 `?query` / `#hash`
  - `command`：高亮第一个非空白单词
  - `path`：高亮 `/` 或 `\` 后的文件名
- `hostOnly?: boolean`：`url` 模式只高亮域名
- `filename?: boolean`：`url` 模式是否高亮文件名，默认 `true`
- `tone?: "primary" | "success"`：高亮颜色语义，默认 `primary`（`success` 可用 `--wb-link-highlight-command-color` 覆盖）

高亮片段使用 `.wb-link-highlight`；命令等需要成功色时使用 `.wb-link-highlight-success`。文本其余部分和所有片段都会做 HTML 转义。`modalLinkRow()` 和 `tooltipLinkRow()` 默认使用 URL 高亮，也接受相同的 `LinkHighlightOptions`。

## 第三方许可

```ts
import {
  loadLicenses,
  clearLicensesCache,
  openLicensesModal
} from "@vanadiry/web-base";
```

从 `${assetsBase}/licenses.json` 读取许可信息，`openLicensesModal()` 打开折叠式许可弹窗，支持查看正文和跳转来源链接。

许可文件格式：

```json
{
  "licenses": [
    {
      "name": "Example",
      "author": "Author",
      "license": "MIT",
      "source": "https://example.com",
      "subline": "Optional note",
      "licenseText": ["example"]
    }
  ],
  "texts": {
    "example": "Full license text..."
  }
}
```

- `loadLicenses()` 带缓存，失败会清除缓存
- `clearLicensesCache()` 手动清除缓存
- 加载失败时调用 `showError(links.licenseLoadFailed)`
- 标题使用 `settings.thirdPartyLicenses`，副标题使用 `links.licensesSubtitle`

## 图片预览 Lightbox

```ts
import { showLightbox } from "@vanadiry/web-base";

showLightbox("/image.png");

// 可选信息面板
showLightbox("/image.png", {
  ariaLabel: "图片预览",
  title: "图片标题",
  info: '<p>说明文字</p>'
});
```

`LightboxOptions`：

- `title?`：信息面板标题；宽屏显示在关闭按钮下方，窄屏显示在关闭按钮左侧
- `info?`：信息面板正文和附加内容，支持 HTML 字符串或 DOM 节点，可放入任意元素
- `ariaLabel?`：无障碍标签，默认使用 `links.imagePreview`
- `closeLabel?`：关闭按钮标签，默认使用 `common.close`

布局与交互：

- 全屏预览，关闭按钮位于右上角，复用 `.modal-close` 风格
- **宽屏（`>= 800px`）**：信息面板从右侧滑入为独立滚动侧栏，关闭按钮固定在右上角，标题位于关闭按钮下方，正文位于标题下方；点击侧栏不触发遮罩关闭
- **窄屏（`< 800px`）**：信息面板从下方滑入为图片下方区域，关闭按钮位于该区域右上角，标题与关闭按钮同一行并位于其左侧，正文位于这一行下方；内容超出时滚动整个灯箱内容区，将图片向上推来展示，不在底部区域内单独滚动
- 信息面板打开时从侧面/底部滑入，关闭时滑出；图片保持原有的缩放淡入/退出风格
- 底部区域默认基准高度可通过 `--wb-lightbox-mobile-info-height` 调整，默认 `8.5rem`，约可展示一个标题和两行正文；内容不超过基准高度时不产生滚动
- 宽屏侧栏宽度可通过 `--wb-lightbox-sidebar-width` 调整，默认 `360px`，最大不超过 `45vw`
- 点击图片舞台空白处或关闭按钮退出，退出动画与 Modal 使用相同的退出曲线与缩放
- 支持滚轮缩放、触屏双指缩放、双击复位、放大后拖拽平移；图片居中、缩放和拖拽边界均按除去侧栏后的图片舞台计算
- 自动锁定滚动并归还焦点；Tab 焦点循环包含关闭按钮和 `info` 内的可聚焦元素
- 支持 Esc 关闭；使用 `zIndex.lightbox` 参与动态浮层层级
- 不传 `info` 时保持单图模式，窄屏不产生额外滚动

## Tooltip

```ts
import {
  showTooltip,
  hideTooltip,
  pinTooltip,
  closeTooltip,
  isTooltipPinned,
  tooltipHeader,
  tooltipTitle,
  tooltipSubtitle,
  tooltipBody,
  tooltipDivider,
  tooltipLinkRow
} from "@vanadiry/web-base";

el.addEventListener("mouseenter", (e) => showTooltip(e));
el.addEventListener("mouseleave", hideTooltip);
```

基础用法：

- `showTooltip(event, html?)`：有 `html` 时使用指定内容；否则从目标最近的 `[data-tip]` 读取
- `hideTooltip()`：隐藏悬浮 Tooltip；已固定的 Tooltip 不受影响
- `pinTooltip(event, html?)`：在 `tooltip.pinnable: true` 时固定 Tooltip，重复点击同一触发器或再次调用会切换关闭
- `closeTooltip()`：关闭悬浮与固定状态的 Tooltip
- `isTooltipPinned()`：当前是否存在固定状态的 Tooltip
- 自动判断上方/下方位置并限制在视口内，长内容自动换行
- 出现时淡入并轻微上移，隐藏时快速淡出
- 层级使用 `zIndex.tooltip`

### 固定与可交互模式

配置 `tooltip.pinnable: true` 后，可以用 `pinTooltip` 固定 Tooltip：

- 固定状态右上角显示关闭按钮，按钮绝对定位，不改变 Tooltip 宽度
- 触发器添加 `data-wb-floating-open="true"`（保留旧属性 `data-wb-tooltip-pinned="true"` 兼容）并显示主题色轮廓
- 从同一触发器的悬浮预览切换为固定时不重播进入动画，固定期间该触发器不再显示悬浮预览
- 点击外部每次只关闭最上层固定 Tooltip，按 `Esc` 也只关闭最上层
- 固定状态恢复指针事件，内部按钮可交互，也可以继续嵌套悬浮 Tooltip
- 支持多层固定嵌套：触发器位于已固定 Tooltip 内时创建子层，子层层级自动高于父层；关闭父层会一并关闭子层
- 点击 Modal 等其他浮层区域时由该浮层自己处理，固定 Tooltip 不会被连带关闭
- 固定模式下链接恢复点击和悬停下划线
- 随窗口尺寸和滚动位置更新定位
- 关闭 `pinnable` 时只能悬浮查看，Tooltip 保持 `pointer-events: none`

### 浮层卡片绑定

`bindFloatingCard(trigger, options)` 把任意元素绑定为点击打开的浮层 Card，统一处理触发、关闭和层级：

```ts
import {
  bindFloatingCard,
  cardSection,
  cardDivider
} from "@vanadiry/web-base";

const handle = bindFloatingCard(button, {
  content: () =>
    cardSection("标题") + cardDivider() + cardSection("内容")
});
```

Card 只支持两种形态：

- 静态元素：直接使用 `card()` 或 `.wb-card`
- 浮层 Card：使用 `bindFloatingCard()` 绑定点击触发器，点击打开/关闭

`bindFloatingCard` 只绑定点击触发，内容会放入 `.wb-card` 表面内部；悬浮信息展示使用 Tooltip API：

- Tooltip：`showTooltip` / `hideTooltip`，只读悬浮小窗
- 固定 Tooltip：`pinTooltip`，受 `tooltip.pinnable` 控制
- 浮层 Card：`bindFloatingCard`，点击打开的可交互卡片

`FloatingCardOptions`：

- `content: string | (() => string)`：卡片内容，放入 `.wb-card-content`
- `preventDefault?: boolean`：点击时阻止默认行为，默认 `true`
- `placement?: "auto" \| "top" \| "bottom" \| "left" \| "right"`：打开方向，默认 `auto`，Card 优先下方并在空间不足时翻转
- `align?: "start" \| "center" \| "end"`：与触发器的对齐方式，默认 `start`
- `width?: number \| string`：卡片宽度，数字按 `px` 处理；默认由内容决定
- `ariaLabel?: string`：卡片无障碍标签，默认读取触发器的 `aria-label` 或文本

无障碍与关闭行为：

- 触发器自动获得 `aria-haspopup="dialog"`、`aria-expanded` 和 `aria-controls`
- 打开时焦点移入卡片内第一个可聚焦元素，没有可聚焦元素时聚焦卡片本身
- 关闭后焦点回到触发器；点击外部关闭时不会抢占新点击目标的焦点
- 关闭按钮使用 `.wb-floating-close`，同时保留 `.wb-tooltip-close` / `data-wb-tooltip-close` 兼容
- 打开期间触发器添加 `data-wb-floating-open="true"`，同时保留 `data-wb-tooltip-pinned="true"` 兼容

返回句柄包含 `trigger`、`open()`、`close()`、`toggle()`、`isOpen()`、`isPinned()`、`setContent()`、`destroy()`；点击外部、Esc 和关闭按钮沿用统一浮层关闭策略。

### 组合内容块

类似弹窗，Tooltip 也可以用小内容块组合复杂提示：

```ts
const html =
  tooltipHeader({
    title: "第 01 集",
    subtitle: "正片，24 分钟"
  }) +
  tooltipBody("这是正文内容。") +
  tooltipDivider() +
  tooltipLinkRow("https://github.com/Vanadiry/web-base") +
  tooltipDivider() +
  tooltipBody("链接在 Tooltip 中只作普通展示，不响应悬浮或点击。");

el.addEventListener("mouseenter", (e) => showTooltip(e, html));
el.addEventListener("mouseleave", hideTooltip);
```

- `tooltipTitle(text)` / `tooltipSubtitle(text)`：单独的标题或小标题文本块
- `tooltipHeader({ title?, subtitle? })`：组合标题与小标题
- `tooltipBody(content)`：正文区域，支持任意 HTML，并启用 `select-text`
- `tooltipDivider()`：横跨 Tooltip 左右边缘的分隔线
- `tooltipLinkRow(url, label?, options?)`：普通展示的链接行，不提供悬浮、点击或下划线效果；默认高亮域名和文件名，可通过 `options` 设置 `kind` / `hostOnly` / `filename` / `tone`
- Tooltip 内所有 `<a>` 也会被样式重置为普通文本展示（`color: inherit`、无下划线、无指针效果）
- `.wb-tooltip-divider` 使用负外边距抵消 Tooltip 内边距，因此分隔线是真正的全宽分隔

## 表单输入

```html
<input class="wb-input" type="text" placeholder="输入内容" />
<input class="wb-input wb-input-lg" type="text" />
<textarea class="wb-textarea" rows="4" placeholder="多行文本"></textarea>
<span class="wb-select">
  <select>
    <option value="a">选项 A</option>
    <option value="b">选项 B</option>
  </select>
</span>
<input class="wb-radio" type="radio" name="demo" checked />
<input class="wb-checkbox" type="checkbox" checked />
```

- `.wb-input` / `.wb-textarea`：默认控件高度、圆角、`--wb-input` 背景和 `--wb-border-control` 描边
- `.wb-input-xs` / `.wb-input-lg`：输入框小号 / 大号尺寸修饰；文本域可叠加组合以复用字号、内边距和圆角
- `.wb-select`：包裹原生 `select`，隐藏浏览器默认箭头，内置主题色箭头并自动预留右侧空间
- `.wb-select-xs` / `.wb-select-lg`：下拉选单小号 / 大号尺寸修饰
- `.wb-radio` / `.wb-checkbox`：直接使用系统原生控件，通过 `accent-color` 跟随 `--wb-primary`，不重绘边框、圆点或对勾；支持原生 `indeterminate`
- 禁用状态降低透明度；焦点样式沿用原生控件与全局 `:focus-visible`
- placeholder 使用 `--wb-sub-dim`；hover 增强描边；disabled 降低透明度；`aria-invalid="true"` 使用 `--wb-danger` 描边
- 焦点轮廓沿用全局 `:focus-visible`，不单独覆盖
- 可用 `--wb-input-height`、`--wb-input-font-size`、`--wb-textarea-min-height`、`--wb-select-arrow-inset`、`--wb-select-arrow`、`--wb-select-arrow-color` 按需覆盖

## KV 展示

```html
<div class="wb-kv-list">
  <div class="wb-kv-row">
    <div class="wb-kv-key">
      <div class="wb-kv-label">监听地址</div>
      <div class="wb-kv-sub">bind_addr</div>
    </div>
    <div class="wb-kv-value">127.0.0.1</div>
  </div>
  <div class="wb-kv-row">
    <div class="wb-kv-key">
      <div class="wb-kv-label">数据目录</div>
      <div class="wb-kv-sub">data_home</div>
    </div>
    <div class="wb-kv-value"><span class="wb-kv-empty">未设置</span></div>
  </div>
</div>
```

- `.wb-kv-list` / `.wb-kv-row`：参数或配置信息的双列展示容器与行布局，宽度默认自适应父容器，也可直接设置宽度
- 列宽支持自定义：`--wb-kv-columns` 可覆盖完整列模板，`--wb-kv-key-width` / `--wb-kv-value-width` 分别调整左右列宽
- 480px 以下默认自动堆叠为单列，值左对齐；设置了 `--wb-kv-columns` 时按自定义列模板显示
- `.wb-kv-key`：左侧标签区域，内部使用 `.wb-kv-label` 主标签和 `.wb-kv-sub` 辅助说明
- `.wb-kv-value`：右侧等宽值文本，自动截断；`.wb-kv-empty` 用于空值占位
- 行悬浮或聚焦背景高亮复用 `.wb-hover-highlight` 的 `--wb-active`，圆角使用 `--radius-control`

## 长按确认

```ts
import { bindHoldConfirm, type HoldConfirmState } from "@vanadiry/web-base";
```

```html
<button id="danger-confirm" type="button" class="wb-btn wb-btn-danger-outline">
  重建索引
</button>
```

```ts
const button = document.getElementById("danger-confirm") as HTMLButtonElement;
const handle = bindHoldConfirm(button, {
  duration: 1500,
  armTimeout: 5000,
  completeDelay: 120,
  exclusive: true,
  onStateChange(state) {
    // idle / armed / holding
  },
  onConfirm() {
    // 执行危险操作
  }
});

handle.reset(); // 手动复位
handle.destroy(); // 销毁并解绑事件
```

- `duration?`：长按完成时长，默认 `1500ms`
- `armTimeout?`：待确认状态自动复位时长，默认 `5000ms`；设为 `0` 不自动复位
- `completeDelay?`：完成后延迟触发 `onConfirm` 的时长，默认 `120ms`
- `exclusive?`：与其他带 `exclusive: true` 的实例互斥复位，默认 `false`
- `onStateChange?`：状态变化回调，状态为 `idle` / `armed` / `holding`
- `onConfirm?`：长按完成回调
- 返回 `getState()`、`reset()`、`destroy()`
- 附加方式：直接绑定到按钮等元素即可，脚本会自动添加 `.wb-hold-confirm`，销毁时若原本没有该类会自动移除；不要求额外子元素或包裹结构
- 交互：短按进入 `armed`，持续按住进入 `holding` 并写入 `--wb-hold-progress`；键盘 Space / Enter 同样支持；移出、取消、失焦会复位或回到待确认状态；完成后自动抑制紧随的 click
- 样式：进度由 `.wb-hold-confirm::before` 使用 `--wb-hold-progress` 和 `--wb-hold-fill-bg` 绘制；状态通过 `data-wb-hold-state` 输出，待确认与按住时元素文字颜色使用 `--wb-primary`

## Switch

```ts
import { switchHtml } from "@vanadiry/web-base";
```

```html
<label class="demo-switch">
  <!-- 将 switchHtml 返回值放到这里 -->
</label>
```

```ts
container.innerHTML = switchHtml("demo-switch", true, {
  disabled: false,
  ariaLabel: "启用功能",
  radius: "0.5rem",
  thumbRadius: "0.35rem"
});
```

返回隐藏 checkbox（`.switch-input`）和轨道（`.switch`，选中时带 `.is-on`）。圆角通过 `--wb-switch-radius` / `--wb-switch-thumb-radius` 控制，默认胶囊圆角。

## 滑动条

```ts
import { sliderHtml, syncSlider, bindSlider } from "@vanadiry/web-base";
```

使用原生 `<input type="range">`，由 `.slider` 提供统一轨道、填充进度和滑块样式：

```ts
container.innerHTML = sliderHtml("volume", 35, {
  min: 0,
  max: 100,
  step: 1,
  ariaLabel: "音量"
});

const unbind = bindSlider(
  document.getElementById("volume") as HTMLInputElement,
  (value) => console.log(value)
);

// 程序修改 value 后同步填充进度
slider.value = "60";
syncSlider(slider);

// 销毁时解绑
unbind();
```

也可以直接写原生 input：

```html
<input id="volume" class="slider" type="range" min="0" max="100" value="35" />
```

`SliderOptions`（`sliderHtml`）：

- `min?` / `max?` / `step?`：范围与步进，默认 `0` / `100` / `1`
- `value`：初始值
- `disabled?`、`ariaLabel?`
- `className?`：附加 class
- `color?`：覆盖 `--wb-slider-color`
- `trackHeight?`、`trackRadius?`：覆盖轨道尺寸/圆角
- `thumbSize?`、`thumbRadius?`：覆盖滑块尺寸/圆角

可用 CSS 变量统一调整：

- `--wb-slider-height`：控件点击高度，默认 `1.25rem`
- `--wb-slider-track-height` / `--wb-slider-track-radius`
- `--wb-slider-thumb-size` / `--wb-slider-thumb-radius`
- `--wb-slider-color`：已填充轨道和滑块颜色，默认 `var(--wb-primary)`

`sliderHtml()` 会写入初始 `--wb-slider-fill`；`bindSlider()` 会在拖动时同步更新，`syncSlider()` 可在程序修改值后手动同步。Firefox 同时使用 `::-moz-range-progress`。

## 独立滚动区域

```ts
import {
  scrollAreaClass,
  createScrollArea,
  type ScrollAreaOptions
} from "@vanadiry/web-base";
```

用于侧栏、目录、列表等需要在固定高度内独立滚动的区域；只负责滚动容器本身，内部元素结构、样式和间距完全由项目决定。

```ts
const className = scrollAreaClass({
  axis: "y",
  scrollbar: "hidden",
  className: "flex-1 min-h-0 pb-6"
});
// "scroll-area scroll-area-hidden flex-1 min-h-0 pb-6"

const el = createScrollArea({
  axis: "y",
  scrollbar: "thin",
  className: "p-3 max-h-[calc(100vh-8rem)]"
});
el.innerHTML = "<!-- 任意内部内容 -->";
```

也可以直接在模板中使用 class：

```html
<div class="scroll-area scroll-area-hidden flex-1 min-h-0 pb-6">
  <!-- 内部内容 -->
</div>

<div class="scroll-area-frame bg-surface-alt rounded-control">
  <div class="scroll-area scroll-area-thin p-3 max-h-[calc(100vh-8rem)]">
    <!-- 内部内容 -->
  </div>
</div>
```

> 需要给滚动区域加边框、圆角或背景时，建议像上面这样套一层 `.scroll-area-frame`：由外层负责 `overflow: hidden` 和圆角，内层只负责滚动。Chromium 中自定义 `::-webkit-scrollbar` 会盖住直接写在滚动容器上的右侧圆角，外层 frame 可以避免这个问题。

`ScrollAreaOptions`：

- `axis?: "y" | "x" | "both"`：滚动方向，默认 `y`
- `scrollbar?: "auto" | "thin" | "hidden"`：滚动条样式，默认 `auto`（跟随全局 `style.customScrollbar`）
- `className?: string`：额外附加到容器上的 class

滚动区域自带 `min-height: 0`、`overscroll-behavior: contain`，适合放进 flex 布局中避免撑开父容器和滚动穿透。

## 小标题

```ts
import { sectionTitle } from "@vanadiry/web-base";
```

带主题色竖条的小标题，用于设置分组、管理区块、详情页小节等：

```ts
const html = sectionTitle("外观", {
  extra: '<span class="text-xs text-sub">(3)</span>'
});
```

也可以直接使用 class：

```html
<div class="wb-section-title">
  <span class="wb-section-bar" aria-hidden="true"></span>
  <h3 class="wb-section-title-label">外观</h3>
  <span class="text-xs text-sub">(3)</span>
</div>
```

`SectionTitleOptions`：

- `as?: "h2" | "h3" | "h4" | "div" | "span"`：标题标签，默认 `h3`
- `extra?: string`：标题后的附加 HTML，例如数量、按钮
- `className?: string`：外层附加 class
- `labelClassName?: string`：标题文字附加 class
- `id?: string`：标题文字 id

可通过 CSS 变量调整外观：

- `--wb-section-title-gap`
- `--wb-section-bar-width` / `--wb-section-bar-height` / `--wb-section-bar-color`
- `--wb-section-title-color` / `--wb-section-title-size`

## 进度面板

```ts
import { createProgressPanel } from "@vanadiry/web-base";

const panel = createProgressPanel({
  title: "导入数据",
  mode: "topbar",
  percent: 0,
  status: "准备中…",
  detail: "",
  cancel: () => {
    // 项目自行发送取消请求
  },
  cancelText: "中止任务"
});

panel.setStatus("正在导入");
panel.setProgress(45, "已处理 45%");
panel.setTone("success");
panel.close();
```

`ProgressPanelOptions`：

- `title: string`：标题
- `mode?: "exclusive" | "topbar"`：默认 `exclusive`
  - `exclusive`：全屏独占，遮罩覆盖整个视口，背景节点全部设为 `inert`，Tab 焦点限制在面板内
  - `topbar`：半独占，遮罩从 `topOffset` 开始，默认只把 `#page-scroll` 设为 `inert`，顶栏保持可操作
- `topOffset?: string`：`topbar` 模式顶部偏移，默认 `var(--topbar-h, 0px)`
- `percent?: number`：初始百分比
- `status?: string`、`detail?: string`：状态与详情文本
- `tone?: "progress" | "success" | "warning" | "error"`：进度条配色，默认 `progress`
- `cancel?: () => void | Promise<void> | null`：传入时显示终止按钮；点击后按钮禁用，Promise reject 会恢复
- `cancelText?: string`：终止按钮文字，默认 `common.cancel`
- `wide?: boolean`：宽卡片
- `zIndex?: number`：覆盖 `zIndex.progress`
- `inertTarget?: HTMLElement | string | null`：`topbar` 模式的内容区；默认 `#page-scroll`，传 `null` 禁用
- `onClose?: () => void`：关闭时回调

返回 `ProgressHandle`：

- `el`：遮罩 DOM 元素
- `setTitle(text)`
- `setStatus(text)`
- `setDetail(text)`
- `setPercent(percent)`：限制在 0–100
- `setProgress(percent, detail?)`
- `setTone(tone)`
- `setColor(color)`：直接设置进度条 CSS 颜色，传入空串恢复 tone
- `close()` / `closed()`

进度面板只负责展示，不内置 SSE、槽位列表、耗时统计或后端取消协议。

## 顶栏交互

```ts
import { initTopbarBehavior } from "@vanadiry/web-base";
initTopbarBehavior();
```

库只提供顶栏交互和收起行为，不固定顶栏内容，元素结构和内容由项目自行配置。默认查找 `#topbar`，也支持通过 `root` 指定一个或多个顶栏：

```html
<header class="wb-topbar" data-wb-topbar>
  <button type="button" data-topbar-menu-btn>菜单</button>
  <div data-topbar-menu class="hidden">...</div>
  <button type="button" data-topbar-collapse>收起</button>
</header>
<header class="wb-topbar" data-wb-topbar>
  ...
</header>
```

```ts
initTopbarBehavior({
  root: "[data-wb-topbar]",
  menuButton: "[data-topbar-menu-btn]",
  menu: "[data-topbar-menu]",
  menuChevron: "[data-topbar-menu-chevron]",
  collapseButton: "[data-topbar-collapse]"
});
```

`root` 为选择器时，匹配到的每个顶栏都会独立初始化，菜单互斥按实例区分。

顶栏布局原语只提供结构和间距，不固定内部元素：

```html
<header class="wb-topbar">
  <div class="wb-topbar-inner">
    <div class="wb-topbar-group">品牌与导航</div>
    <div class="wb-topbar-spacer"></div>
    <div class="wb-topbar-group">
      <button class="wb-btn wb-btn-ghost">操作</button>
      <span class="wb-topbar-separator" aria-hidden="true"></span>
      <button class="wb-btn wb-btn-ghost">设置</button>
    </div>
  </div>
</header>
```

- `.wb-topbar-group` 使用 `--wb-topbar-item-gap` 统一组内间距
- `.wb-topbar-spacer` 使用弹性空间分离左右组
- `.wb-topbar-separator` 只分隔语义不同的块
- `.wb-topbar-inner` 使用 `--wb-topbar-padding-x` 和 `--wb-topbar-group-gap`，高度使用 `--topbar-h`
- 480px 以下自动收紧为 `12px / 8px / 2px`

默认元素和兼容配置：

- 菜单按钮 `#nav-menu-btn`
- 下拉菜单 `#nav-menu`
- 箭头 `#nav-menu-chevron`
- 矮屏收起按钮 `#header-collapse-btn`（默认只在高度 `<= 599px` 显示）
- 恢复按钮 `#header-restore`（自动创建，类名 `.header-restore`）

功能：

- 点击菜单按钮展开/收起，外部点击、`Esc`、窗口变宽到 `mobileBreakpoint` 时关闭
- 菜单开关通过事件互斥，默认事件名 `web-base-menu`，可通过 `eventName` 覆盖
- 高度不足时手动收起当前顶栏，动画收起到 14px；`Esc` 或窗口高度恢复到 `collapseHeight` 时展开
- 多个顶栏时收起状态互相独立，每个顶栏都有独立的 `.header-shell`、`.header-collapsed` 和 `.header-restore`
- 单个顶栏收起时同步设置 `body.header-collapsed` 和 `--topbar-h: 0px`
- 多个顶栏时不会修改全局 `--topbar-h`，项目需按所有顶栏总高度自行设置
- 减少动效时跳过高度动画

`TopbarOptions` 支持 `root`、`menuButton`、`menu`、`menuChevron`、`collapseButton`、`restoreButton`、`shell`、`eventName`、`instanceId`、`defaultCollapsed`（默认 `false`）、`mergeCollapsed`（默认 `true`）、`expandLabel`、`mobileBreakpoint`（默认 `800`）、`collapseHeight`（默认 `600`），并保留旧版 `*Id` 配置。

### 编程控制收起

初次化后的顶栏都可以通过 API 控制，即使没有绑定收起按钮：

```ts
import {
  collapseTopbar,
  expandTopbar,
  toggleTopbar,
  collapseAllTopbars,
  expandAllTopbars,
  toggleAllTopbars,
  isTopbarCollapsed
} from "@vanadiry/web-base";

collapseTopbar();                 // 默认 #topbar，或第一个已初始化顶栏
collapseTopbar("#sub-topbar");    // 收起指定顶栏
toggleAllTopbars();               // 全部切换
isTopbarCollapsed("[data-wb-topbar]");
```

- `collapseTopbar(target?)` / `expandTopbar(target?)` / `toggleTopbar(target?)`：target 支持元素或选择器，省略时作用于 `#topbar`，找不到时作用于第一个已初始化顶栏
- `collapseAllTopbars()` / `expandAllTopbars()` / `toggleAllTopbars()`：作用于所有已初始化顶栏
- `isTopbarCollapsed(target?)`：查询目标顶栏当前是否处于收起状态
- 重复初始化同一顶栏根元素会被忽略
- 收起时按需创建恢复按钮，并沿用高度动画和减少动效策略
- 每个收起的顶栏都有自己的恢复指示条；当所有顶栏都开启 `mergeCollapsed` 且全部收起时，合并为最上方的一个指示条，点击后展开全部顶栏
- 只要有一个顶栏关闭 `mergeCollapsed`，所有顶栏各自保留独立指示条

## 折叠项

```ts
import {
  disclosureItem,
  bindDisclosures,
  setDisclosureOpen,
  toggleDisclosureItem
} from "@vanadiry/web-base";
```

`disclosureItem(options)` 生成单个折叠行：

- `title`：标题
- `subtitle`、`subline`：可选副标题和说明
- `tag`：可选右侧小标题，例如许可证名称
- `titleHref` / `titleTarget`：标题作为普通链接
- `titleAction`：标题作为按钮，输出 `data-disclosure-action` 供调用方绑定
- `content`：折叠内容 HTML；不传时渲染为不可折叠静态行
- `open`：初始是否展开
- `id`：基础 id，自动派生 `-body`

```ts
const html = disclosureItem({
  title: "web-base",
  subtitle: "作者：Vanadiry",
  tag: "MIT",
  titleAction: "https://github.com/Vanadiry/web-base",
  content: "<p>许可正文</p>"
});
bindDisclosures(container);
```

`bindDisclosures(root)` 负责整行点击、展开按钮和键盘按钮交互，返回解绑函数；`setDisclosureOpen(item, open)` 可编程控制单个折叠项。展开内容使用网格行高过渡，收起时设置 `inert` 与 `aria-hidden`，减少动效时跳过高度动画。

## 卡片

```ts
import { card, highlightText } from "@vanadiry/web-base";
```

`card(options)` 生成通用卡片：

- 带 `media`、`image`、`iconName`、`title`、`subtitle`、`detail` 或 `trailing` 时，渲染为行式卡片 `.wb-card-row`
- 只传 `text` 或 `textHtml` 时，渲染为文本卡片 `.wb-text-box`
- `href` 将整卡渲染为链接，`action` 将整卡渲染为按钮并输出 `data-card-action`
- `highlight` 可为 `title`、`subtitle`、`detail`、`text` 高亮关键词
- `maxHeight`、`scrollbar` 控制文本卡片滚动区域
- `lines` 按字段限制文本行数，例如 `lines: { detail: 1 }`；超出部分通过 `-webkit-line-clamp` 截断
- `lineChars` 控制高亮截断时的每行估算字符数，默认 `24`
- 有 `highlight` 且字段被行数限制时，`highlightText` 会优先把第一个高亮匹配放在中间并截断左右，避免高亮被截掉
- `content` 接收任意卡片内容 HTML，可配合 `cardSection()`、`cardDivider()` 组合文本、混合文本、分隔线、图表等复杂内容
- 卡片正文统一使用 12px / `--wb-sub` / 1.6 行高；卡片标题使用 14px / `--wb-text`；复杂卡片的普通 section 默认是正文，需要标题时使用 `cardSection("标题", { title: true })`
- `bordered` 添加静态外框类 `.wb-card-bordered`，默认 `false`
- `elevated` 添加浮层阴影类 `.wb-card-elevated`，默认 `false`
- `overlay` 添加覆盖层表面预设 `.wb-card-overlay`（浮层外框 + 浮层阴影），默认 `false`
- `radius` 写入 `--wb-card-radius`，例如 `radius: "var(--radius-modal)"`
- 默认卡片无外框、无阴影；更细的 `--wb-card-bg`、`--wb-card-border-color`、`--wb-card-border-width`、`--wb-card-shadow`、`--wb-card-padding` 可通过 CSS 变量或 `className` 配置
- 图片和图标媒体使用 `.wb-card-media`，默认 `2.5rem` 方形裁切

```ts
const result = card({
  href: "/subject?id=1",
  image: "/cover.jpg",
  title: "标题",
  subtitle: "副标题",
  detail: "详情信息",
  trailing: "#123",
  highlight: "标题"
});
```

```ts
const borderedCard = card({
  bordered: true,
  content: cardSection("带外框的卡片")
});

const overlayCard = card({
  overlay: true,
  radius: "var(--radius-modal)",
  content: cardSection("复用浮层表面，但圆角由卡片自己决定")
});
```

```ts
const ratingCard = card({
  content:
    cardSection("ELO 评分") +
    cardSection(mixedTextHtml) +
    cardDivider() +
    cardSection("我的评分") +
    cardSection(myRateHtml) +
    cardDivider() +
    cardSection(chartHtml)
});
```

`cardSection(content, options?)` 生成 `.wb-card-section` 内容块，`options.title` 为 `true` 时额外添加 `.wb-card-section-title`，`options.className` 可附加自定义类；`cardDivider()` 生成 `.wb-card-divider` 分隔线。

```ts
const cardHtml = card({
  content:
    cardSection("ELO 评分", { title: true }) +
    cardSection("正文说明统一为 12px 小字。") +
    cardDivider() +
    cardSection("我的评分")
});
```

`highlightText(text, query, options?)` 先转义文本，再按普通字符串或关键词数组包裹 `.wb-text-highlight`；默认不区分大小写，可通过 `caseSensitive: true` 开启区分大小写。传入 `maxLength` 时会在截断时保留高亮匹配，默认 `keepMatch: true`，可设为 `false` 按普通尾部截断。

### 文本框

`textBox(content, options?)` 保留为兼容封装，等价于只有 `textHtml` 的 `card()`：

```ts
const html = textBox("纯文本内容", { maxHeight: "8rem", scrollbar: "thin" });
```

`textBox` 的 `content` 按 HTML 插入，纯文本请先转义；新的文本卡片推荐直接使用 `card({ text })`。

## 页脚

```ts
import { footer } from "@vanadiry/web-base";

const html = footer({
  title: "Seshat",
  text: ["版本 3.0.0", "后端能力：..."],
  meta: [
    "AGPL-3.0-only",
    { label: "仓库", href: "https://github.com/Vanadiry/Seshat", target: "_blank" },
    { label: "第三方许可", action: "licenses" }
  ]
});
```

`footer(options)` 生成静态 `<footer class="wb-footer">`：

- `title`：可选标题
- `text`：普通说明文本，字符串或字符串数组
- `meta`：元信息行，项目自动插入分隔线；项目可以是字符串，也可以是带 `href` 的链接或带 `action` 的按钮，按钮输出 `data-footer-action` 供调用方绑定
- `className`：附加 class

Footer 不请求接口、不打开链接、不加载许可，只提供布局与样式。

## 加载条

```ts
import { initLoadBar, beginLoading, endLoading, withLoading } from "@vanadiry/web-base";
```

- `initLoadBar()`：创建 `#load-bar`（延迟 200ms 才显示）
- `beginLoading()` / `endLoading()`：支持并发计数
- `withLoading(task)`：自动包裹 Promise，开始和结束计数

```ts
await withLoading(fetch("/api/data"));
```

## 图标

```ts
import { iconSrc } from "@vanadiry/web-base";
```

`iconSrc(name, fallback?)` 根据 `configure().icons`、`assetsBase` 解析路径或返回绝对 URL。解析规则见 [配置项](./config.md#图标路径解析)。
