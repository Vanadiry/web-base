# 设计与视觉规范

> 本文由AI生成。

本文档记录 `web-base` 的视觉语言、token 约定和组件规则，供开发和接入时遵循。

## 设计原则

- **工具优先**：视觉服务于层级、状态和操作引导，不做无动机装饰
- **紧凑克制**：面向桌面工具和密集型界面，不使用营销页式超大留白
- **中性为底**：默认主题为黑白灰；主题色通过独立主题色切换
- **语义变量**：颜色、圆角、尺寸、描边统一使用 token，不写死魔法数字
- **层级明确**：容器、控件、浮层、分隔线使用不同的视觉语言

## 主题与配色

- 深色：`:root`；浅色：`html.light`
- 主题色：`html[data-theme-color]`，内置 `default` / `pink` / `miku`

表面与文字变量：`--wb-bg` 页面、`--wb-surface` 普通表面、`--wb-surface-alt` 卡片/弹窗、`--wb-surface-raised` 顶栏、`--wb-input` 内凹区域、`--wb-active` 悬停激活、`--wb-active-raised` 顶栏等 raised 表面的悬停激活、`--wb-text` 主要文字、`--wb-sub` 次要文字、`--wb-sub-dim` 弱化文字/默认滚动条滑块。顶栏内会自动把 `--wb-active` 映射为 `--wb-active-raised`，使顶栏按钮选中/悬停底色比普通表面更深一档。

### 主要色

实心主要按钮背景用 `--wb-primary-solid`，按钮文字用 `--wb-primary-contrast`；高亮、焦点、描边用 `--wb-primary`。

| 主题 | 模式 | `--wb-primary` | `--wb-primary-solid` | `--wb-primary-contrast` |
| --- | --- | --- | --- | --- |
| 默认 | 深色 | `#d4d4d4` | `#d4d4d4` | `#1c1c1c` |
| 默认 | 浅色 | `#404040` | `#4f4f4f` | `#ffffff` |
| 粉色 | 深色 | `#fb7299` | `#c43b6a` | `#ffffff` |
| 粉色 | 浅色 | `#fb7299` | `#fb7299` | `#ffffff` |
| 葱绿 | 深色 | `#39c5bb` | `#19766f` | `#ffffff` |
| 葱绿 | 浅色 | `#39c5bb` | `#39c5bb` | `#ffffff` |

- 亮色主题的实心按钮必须压暗或调整对比，不能直接用亮色配白字
- 深色默认主题用浅色实心按钮 + 深色文字；浅色默认主题用中深灰，避免接近纯黑
- 新主题必须同时定义 `--wb-primary-contrast`

### 状态色

成功：`--wb-success` / `--wb-success-bg`；警告：`--wb-warning` / `--wb-warning-bg`；危险：`--wb-danger` / `--wb-danger-bg`。

| 主题 | `--wb-danger` | 深色背景 | 浅色背景 |
| --- | --- | --- | --- |
| 默认 | `#dc2626` | `#3a1a1a` | `#fee2e2` |
| 粉色 | `#d13b63` | `#3b1d28` | `#fbe1e8` |
| 葱绿 | `#cc4b46` | `#3a211f` | `#fbe3e1` |

`--wb-toast-error` / `--wb-toast-error-bg` 复用 `--wb-danger` / `--wb-danger-bg`。

## 圆角体系

同心圆角规则：内外圆角共享同一圆心，内层圆角按外层圆角减去间距计算，并带最小圆角兜底：

```text
内层圆角 = max(最小圆角, 外层圆角 - 内边距)
```

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `--radius-chip` | `0.375rem`（6px） | 徽章、小标题条、小标签 |
| `--radius-control-xs` | `0.375rem`（6px） | 小按钮 `.wb-btn-xs` |
| `--radius-control` | `0.5rem`（8px） | 默认按钮、独立控件、输入框、列表行 |
| `--radius-control-lg` | `0.625rem`（10px） | 大按钮 `.wb-btn-lg` |
| `--radius-card` | `0.75rem`（12px） | 普通卡片、面板 |
| `--radius-modal` | `0.875rem`（14px） | 弹窗 |
| `--radius-nested-min` | `0.375rem`（6px） | 嵌套圆角下限 |
| `--radius-pill` | `9999px` | Switch、进度条、胶囊元素 |
| `--wb-card-padding` | `1rem`（16px） | 卡片内边距，参与嵌套计算 |

- `.wb-concentric` 计算 `--radius-nested = max(--radius-nested-min, 外层圆角 - --wb-card-padding)`，供自定义嵌套面板使用
- 内置按钮、图标按钮、关闭按钮、链接行、正文框等控件始终使用 `--radius-control-xs`、`--radius-control`、`--radius-control-lg` 三档尺寸圆角，不因位于卡片或弹窗内而改变
- 弹窗 `.wb-modal` 自动以 `--radius-modal` 作为外层圆角，并基于它计算 `--radius-nested`
- 同一个控件在页面、卡片和弹窗中保持一致圆角；需要贴合自定义外层时显式使用 `--radius-nested`
- 计算结果小于 `--radius-nested-min` 时必须回退到最小值，不能压成直角
- 仅使用 CSS `border-radius` 圆弧，不依赖 squircle

## 描边与层级

| 变量 | 默认映射 | 用途 |
| --- | --- | --- |
| `--wb-divider` | `var(--wb-bord-light)` | 列表行、标题栏、底部操作区分隔线 |
| `--wb-border-subtle` | `var(--wb-bord-mid)` | 可选低对比容器边缘 |
| `--wb-border-floating` | `var(--wb-bord-mid)` | 弹窗、Tooltip 等浮层边缘 |
| `--wb-border-control` | `var(--wb-bord-strong)` | 明确描边控件，如 `.wb-btn-outline`、危险描边 |
| `--wb-control-bg` | 深色 `rgba(255,255,255,0.08)` / 浅色 `rgba(0,0,0,0.06)` | 中性按钮轻微填充 |

- 分隔线只画在内容之间，不包围整个区块
- 普通卡片/面板靠背景色阶、间距和字号区分，不默认叠加边框和阴影；需要外框或浮层表面时显式使用 `.wb-card-bordered`、`.wb-card-elevated`、`.wb-card-overlay`
- 只有浮层（Modal / 浮层 Card / Toast / Tooltip）使用阴影；浮层边缘保持低对比
- 中性按钮默认轻微填充、无描边；需要描边时显式使用 `.wb-btn-outline`
- 状态边框只用于焦点、选中、错误、警告
- 卡片套卡片时，内层优先用底色变化或单侧分隔线
- 不在卡片上使用彩色顶边/左边强调条，除非表示真实状态
- 不同时在大量卡片上叠加 `border + shadow + background`
- Card 是表面原语，通过 `--wb-card-bg`、`--wb-card-radius`、`--wb-card-border-width`、`--wb-card-border-color`、`--wb-card-shadow` 和 `--wb-card-padding` 控制表面；默认值保持无外框、无阴影、`--radius-card`
- Modal 与浮层 Card 复用 `.wb-card` 表面；Modal 通过 `.wb-modal` 覆盖弹窗圆角与浮层边框，浮层 Card 使用 `.wb-card-overlay`，两者仍保留各自的布局、定位和交互职责

## 按钮体系

| 类名 | 高度 | 字号 | 用途 |
| --- | --- | --- | --- |
| `.wb-btn-xs` | `1.5rem`（24px） | 12px | 标题旁小操作、多选 |
| `.wb-btn` | `2rem`（32px） | 13px | 默认操作、弹窗、表单、管理页 |
| `.wb-btn-lg` | `2.5rem`（40px） | 14px | 结束任务、进度面板中止等主操作 |
| `.wb-icon-btn` | 同默认按钮 `2rem`（32px） | — | 顶栏、工具栏图标按钮 |
| `.wb-icon-btn-xs` / `.wb-icon-btn-lg` | 同小按钮 / 大按钮 | — | 图标按钮尺寸变体 |

变体按视觉重量分层：

- Ghost：`.wb-btn-ghost` 透明无边框；`.wb-btn-underline` 无底色文字按钮，选中时底部显示主题色横线；`.wb-icon-btn` 透明图标按钮，按下态用强调色，可用 `aria-pressed`
- Soft：`.wb-btn` 中性轻微填充；`.wb-btn-outline` 轻填充加边界，用于复杂背景或需要明确边界的场景；`.wb-btn-danger-outline` 危险淡底加同色系描边
- Solid：`.wb-btn-primary` 实心主要色；`.wb-btn-danger` 实心危险色

规则：

- 所有按钮统一字重 `500`，层级只靠填充色与文字颜色区分
- 同一操作区最多一个 Solid 按钮
- 避免 Solid 危险按钮与危险 Soft 按钮并排出现
- 高度只从以上档位选择，不按页面另写高度
- 图标按钮与普通按钮共用高度档位，不再按使用位置单独定义尺寸
- 顶栏文字导航和图标动作直接复用 `.wb-btn .wb-btn-ghost`，不单独定义顶栏按钮尺寸
- 顶栏布局按 macOS 工具栏思路组织：相关按钮放入 `.wb-topbar-group`，组间使用 `.wb-topbar-spacer` 或 `.wb-topbar-separator`，间距由 `--wb-topbar-*` 变量统一控制，不在单个元素上写特例 margin
- 顶栏收起能力同时支持 DOM 收起按钮和编程 API，可按单个、指定或全部顶栏收起/展开，且没有收起按钮时也可以编程收起
- 每个收起的顶栏都有独立恢复指示条；全部顶栏收起且开启合并时可合并为一个指示条，点击恢复全部
- `.wb-btn-square` 将按钮锁定为宽高相等的方形并清空内边距；可用 `--wb-btn-width` / `--wb-btn-height` 手动固定尺寸，图片内容使用 `<img>`，支持 SVG、PNG、JPG、WebP、GIF、APNG 等任意图片及动态图片，在方形按钮内铺满并按 `object-fit: cover` 裁切
- 圆形按钮不新增单独样式，结合 `.wb-btn-square` 与 `border-radius: var(--radius-pill)` 即可
- 按钮或媒体表面遮罩使用 `.wb-overlay`，默认在 hover、focus-visible、`.is-active` 或 `aria-pressed="true"` 时显示，可叠加任意图标或动态图片，通过 `buttonOverlay()` 生成
- 遮罩与状态边框分离：遮罩负责覆盖层内容与内描边，固定 Tooltip 等状态通过 `--wb-state-ring*` 共享状态轮廓
- 可点击卡片和按钮的悬浮反馈拆成两个独立效果：`.wb-hover-lift` 负责向上平移 2px，`.wb-hover-border` 负责主题色外框；两者可单独或组合附加到任意按钮、卡片或容器
- 独立按钮圆角随尺寸分为 `6px`、`8px`、`10px`，圆角约为高度的 1/4
- 按钮在页面、卡片和弹窗内保持同一组尺寸圆角：`6px` / `8px` / `10px`
- 按钮临时文案变化默认锁定最小宽度，避免布局抖动；需要自适应时配置 `button.autoWidth: true` 或给按钮添加 `data-auto-width`

## 组件规则

### Modal

- 结构：卡片 + 可选标题栏 + body + 可选 footer；尺寸 `sm` 440px / `md` 520px / `lg` 800px / `fill` 85vh
- 卡片：`surface-alt` 背景 + 浮层阴影 + 低对比浮层边缘；body 内滚动使用细滚动条
- header/footer 分隔线默认关闭，通过 `headerDivider` / `footerDivider` 开启，或使用 `modalDivider()`
- 关闭按钮统一使用叉号 `.modal-close`
- 弹窗内按钮等内置控件保持自身尺寸圆角，不强制和外层弹窗圆角等大；自定义嵌套面板可使用 `--radius-nested`

### Toast

- 右下角固定堆叠，默认 `maxVisible: 100`
- 使用专用阴影 `.toast-card`，不用大范围 `shadow-overlay`，避免视口边缘硬切
- 新 Toast 滑入，已有 Toast 平滑上移让位；关闭时剩余 Toast 平滑下移补位
- 支持合并计数、进度条、倒计时、`done()` 状态切换、不可见时暂停倒计时
- 超出视口时内部滚动并隐藏滚动条；默认 `overflow: visible`，仅 `.is-scrollable` 时启用滚动

### Card 文字层级

- 卡片标题、复杂卡片区块标题使用 14px / `--wb-text` / 600 字重
- 卡片正文、说明、副标题、详情和文本卡片统一使用 12px / `--wb-sub` / 1.6 行高
- 复杂卡片内容块默认属于正文，不再继承页面正文的 14px；需要标题时显式使用 `.wb-card-section-title` 或 `cardSection(..., { title: true })`
- `.wb-card-bordered`、`.wb-card-elevated`、`.wb-card-overlay` 只改变卡片表面，不改变文字层级
- 按钮、控件使用 13px，卡片正文不使用 11px 或 13px 等零散字号

### Card 与 Tooltip

- Tooltip 是小型信息展示层，保持紧凑样式，支持悬浮只读与固定模式，不承载复杂卡片表面
- Card 是内容卡片，可以作为页面内静态元素，也可以作为点击打开的浮层
- Card 禁止悬浮触发；浮层 Card 只能点击打开，打开后可交互，点击触发器、外部、Esc 或关闭按钮关闭
- 页面内评分卡等复杂内容使用 Card + `cardSection` + `cardDivider`
- 顶栏按钮点击展示的内容使用浮层 Card；顶栏溢出内容后续使用可固定 Tooltip
- 浮层 Card 支持显式 `placement`、`align`、`width`，默认优先在触发器下方左对齐，空间不足时自动翻转
- 浮层 Card 触发器维护 `aria-haspopup`、`aria-expanded`、`aria-controls`；打开时聚焦卡片内容，关闭后归还触发器焦点

### Tooltip

- 保持小型信息展示定位，与 Card 的内容卡片样式区分
- 支持标题、小标题、正文、全宽分隔线、链接行组合
- 分隔线横跨 Tooltip 左右边缘；链接只做普通展示，不提供悬浮、点击、下划线效果
- 自动处理视口边界翻转和长内容换行
- 出现使用淡入与 4px 轻微位移，隐藏使用更短更直接的退出曲线
- 悬浮模式保持不可交互，只用于查看；固定模式才恢复指针事件并显示右上角关闭按钮
- 固定 Tooltip 可包含按钮等交互元素，内部可继续嵌套悬浮 Tooltip，点击外部或按 Esc 关闭
- 固定触发器使用 `data-wb-floating-open` 标记并显示主题色轮廓，同时保留 `data-wb-tooltip-pinned` 兼容；关闭按钮不占用额外宽度，悬浮预览切固定时不重播动画
- 固定 Tooltip 支持多层嵌套，子层挂在父层内部按钮下并自动获得更高层级，关闭父层级联关闭子层
- 点击外部每次只关闭最上层固定 Tooltip；其他浮层上的点击交给该浮层处理，不会连带关闭下层 Tooltip

### Switch 与 Slider

- `.switch-input` 用固定定位隐藏，避免 `sr-only` 在滚动容器内撑出根页面滚动；圆角变量 `--wb-switch-radius` / `--wb-switch-thumb-radius`
- Slider 使用原生 `input[type=range]`，API 为 `sliderHtml` / `syncSlider` / `bindSlider`
- Slider 变量：`--wb-slider-height`、`--wb-slider-track-height`、`--wb-slider-track-radius`、`--wb-slider-thumb-size`、`--wb-slider-thumb-radius`、`--wb-slider-color`、`--wb-slider-fill`

### 滚动区域

- `.scroll-area` 负责独立滚动、`min-height: 0`、`overscroll-behavior: contain`
- `.scroll-area-thin` / `.scroll-area-hidden` 控制滚动条；需要圆角/背景时套 `.scroll-area-frame`
- 滚动条变量：`--wb-scrollbar-size`、`--wb-scrollbar-radius`、`--wb-scrollbar-track`、`--wb-scrollbar-thumb`、`--wb-scrollbar-thumb-hover`

### 折叠项与文本框

- 折叠项由列表、头部、主体三层组成，支持标题、副标题、说明、右侧标签和可选标题链接/按钮
- 头部整行可点击，标题链接/按钮点击不触发展开；展开内容使用 `inert` 防止折叠时被聚焦
- 展开收起使用 `grid-template-rows` 高度过渡，箭头同步旋转，减少动效时跳过动画
- 卡片统一使用 `.wb-card`：搜索/列表结果是 `.wb-card-row`，许可正文等纯文本是 `.wb-text-box`
- 行式卡片支持媒体/图标、标题、副标题、详情、右侧指标和整卡链接或回调
- 文本卡片支持独立滚动、最大高度、任意文本/html 和可选的 `highlightText` 关键词高亮
- 高亮先转义文本再包裹 `.wb-text-highlight`，不直接拼接未转义内容

### Footer

- 使用语义化 `<footer>` 和 `.wb-footer`，顶部使用 `--wb-divider` 分隔线，不使用 Card 阴影或背景
- 标题 `.wb-footer-title`、普通说明 `.wb-footer-text`、元信息行 `.wb-footer-row`
- 元信息项自动用 `.wb-footer-separator` 分隔，窄屏自动换行
- 操作使用 `.wb-footer-link` 文字样式，套用 `<button>` 或 `<a>`，不使用完整按钮高度
- 不内置版本、许可、仓库等业务字段，由调用方传入内容和 `data-footer-action` 回调

### 第三方许可

- 许可弹窗由 `createModal`、`disclosureItem`、`textBox`、`scroll-area` 组合而成
- 列表行、作者、副标题、许可标签、来源按钮和折叠箭头使用通用折叠项布局
- 正文框使用 `--wb-input` 底色，过长时内部滚动并裁剪圆角

### 链接与命令高亮

- `highlightLink(text, options)`：`kind: "url" | "command" | "path"`；`hostOnly` 只高亮域名，`tone: "success"` 使用成功色
- `url` 高亮域名 + 路径最后一段文件名；`command` 高亮首个非空白单词；`path` 高亮文件名
- 高亮类：`.wb-link-highlight` / `.wb-link-highlight-success`
- 弹窗链接行、Tooltip 链接行均可复用

## 浮层层级与组合

- 浮层打开时按动态层级计算：取基础 z-index 与当前最高可见浮层 + 10 中的较大值
- 动态层级通过 `configure({ dynamicZIndex: true })` 控制，默认开启；关闭后全部退回基础层级
- 内置 Modal / Progress / Lightbox / Toast / Tooltip 已自动参与动态层级
- 任意自定义定位元素都可调用 `markLayer(el, layerName, base?)` 参与动态层级，隐藏/销毁时调用 `releaseLayer(el)` 恢复
- Tooltip、Toast 等浮层即使从弹窗内触发，也会自动高于当前弹窗
- 多个 Modal / Lightbox / Progress 同时存在时，后打开者自动叠在上方
- 组件可自由嵌套组合：弹窗 body 可放按钮，按钮可触发 Tooltip；Tooltip 挂在 `body` 下
- 需要从弹窗中弹出 Toast / Tooltip 时，不要手动写死 `z-index`
- 动态 z-index 无法突破元素的 stacking context：带 `transform` / `filter` / `opacity` / `isolation` 的祖先会限制其层级，需要把浮层提升到该祖先之外挂载
- `position: static` 的元素不参与 z-index；自定义浮层应使用 `fixed` / `absolute` / `sticky` 或作为 flex/grid item
- 在元素显示时调用 `markLayer`，不要仅按元素首次创建时的层级固定

## 组件响应式

- web-base 保证组件在最小约 350px 视口下不横向溢出、不撑破布局；页面级排版由业务项目负责
- Modal 宽度使用 `min(设计宽度, 100vw - 32px - 安全区)`，高度同时限制 `dvh`；底部操作区允许换行
- 卡片、折叠项、文本框、Tooltip、Toast、进度面板使用 `min-width: 0`、最大宽度、截断或换行，长标题、标签和详情不会把容器撑开
- 卡片行标题行允许换行，480px 以下副标题移动到标题下方；标题/副标题截断，右侧指标最大宽度限制
- 卡片文本可按字段设置行数限制；有高亮关键词时截断优先围绕高亮居中，保证匹配内容可见
- 折叠项标题、副标题、右侧标签按可用空间截断，展开内容允许收缩
- 固定 Tooltip 限制最大宽度并支持内容换行；Toast、Progress 保留视口和安全区约束
- 480px 以下使用紧凑内边距与间距，不改变组件结构和尺寸档位
- 断点与 Seshat 保持一致，以 800px 作为主要宽度断点，480px 作为紧凑兜底

## 动效与可访问性

- 动效只服务于状态反馈和空间连续性，不做无意义装饰；必须支持 `prefers-reduced-motion`
- 时长分三档：`--wb-motion-fast`（`120ms`）用于颜色与按压反馈，`--wb-motion-base`（`200ms`）用于遮罩、菜单与淡入淡出，`--wb-motion-slow`（`300ms`）用于弹窗、Toast、进度卡片等浮层
- 缓动分语义：`--wb-ease-standard` 用于常规状态变化，`--wb-ease-enter` 用于进入，`--wb-ease-exit` 用于离开，`--wb-ease-smooth` 为无回弹平滑 spring，支持 `linear()` 的浏览器自动启用近似曲线
- 颜色和悬停反馈保持短促，弹窗、Toast、进度卡片使用平滑 spring 曲线；加载条和旋转指示器使用 `linear`
- Toast 使用 FLIP 位移表现堆叠变化；加载条延迟显示避免闪烁
- 全局 `:focus-visible` 使用强调色轮廓
- Modal / 进度面板 / Lightbox 管理焦点、Esc 关闭和背景 `inert`
- 全局选中、光标、滚动条规则可通过 `configure({ style })` 关闭
- 图标按钮提供 `aria-label` / `title`，状态切换使用 `aria-pressed`

## 需要避免的默认样式

- 蓝紫渐变、彩色光晕、霓虹边框
- 所有元素统一大圆角、统一描边、统一阴影
- 所有块都包 1px 边框，卡片套卡片层层描边
- 所有卡片都加阴影，或静态卡片使用大面积毛玻璃
- 低对比浅灰文字、标题前堆 Emoji、无意义状态徽章
- 所有区块等宽三列卡片、营销页式超大留白
