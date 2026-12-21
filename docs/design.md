# 设计与视觉规范

> 本文由AI生成。

本文档记录 `web-base` 的视觉语言、token 约定和控件视觉规则，供开发和接入时遵循。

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
- 顶栏布局按桌面工具栏思路组织：相关按钮放入 `.wb-topbar-group`，组间使用 `.wb-topbar-spacer` 或 `.wb-topbar-separator`，间距由 `--wb-topbar-*` 变量统一控制，不在单个元素上写特例 margin
- 顶栏收起能力同时支持 DOM 收起按钮和编程 API，可按单个、指定或全部顶栏收起/展开，且没有收起按钮时也可以编程收起
- 每个收起的顶栏都有独立恢复指示条；全部顶栏收起且开启合并时可合并为一个指示条，点击恢复全部
- `.wb-btn-square` 将按钮锁定为宽高相等的方形并清空内边距；可用 `--wb-btn-width` / `--wb-btn-height` 手动固定尺寸，图片内容使用 `<img>`，支持 SVG、PNG、JPG、WebP、GIF、APNG 等任意图片及动态图片，在方形按钮内铺满并按 `object-fit: cover` 裁切
- 圆形按钮不新增单独样式，结合 `.wb-btn-square` 与 `border-radius: var(--radius-pill)` 即可
- 按钮或媒体表面遮罩使用 `.wb-overlay`，默认在 hover、focus-visible、`.is-active` 或 `aria-pressed="true"` 时显示，可叠加任意图标或动态图片，通过 `buttonOverlay()` 生成
- 遮罩与状态边框分离：遮罩负责覆盖层内容与内描边，固定 Tooltip 等状态通过 `--wb-state-ring*` 共享状态轮廓
- 可点击卡片和按钮的悬浮反馈拆成两个独立效果：`.wb-hover-lift` 负责向上平移 2px，`.wb-hover-border` 负责主题色外框；两者可单独或组合附加到任意按钮、卡片或容器
- 列表行或任意容器的悬浮背景高亮统一复用 `.wb-hover-highlight`（`--wb-active`），不重复定义行级 hover 颜色
- 按钮与图标按钮圆角随尺寸分为 `6px`、`8px`、`10px`，并在页面、卡片和弹窗内保持一致
- 按钮临时文案变化默认锁定最小宽度，避免布局抖动；需要自适应时配置 `button.autoWidth: true` 或给按钮添加 `data-auto-width`

## 卡片文字层级

- 卡片标题、复杂卡片区块标题使用 14px / `--wb-text` / 600 字重
- 卡片正文、说明、副标题、详情和文本卡片统一使用 12px / `--wb-sub` / 1.6 行高
- 复杂卡片内容块默认属于正文，不再继承页面正文的 14px；需要标题时显式使用 `.wb-card-section-title` 或 `cardSection(..., { title: true })`
- `.wb-card-bordered`、`.wb-card-elevated`、`.wb-card-overlay` 只改变卡片表面，不改变文字层级
- 按钮、控件使用 13px，卡片正文不使用 11px 或 13px 等零散字号

## 控件视觉约束

## 表单控件

- 文本输入、多行文本、下拉选单和单选/复选框分别使用 `.wb-input` / `.wb-textarea` / `.wb-select` / `.wb-radio` / `.wb-checkbox`
- 高度、内边距、圆角沿用 `--wb-control-height*`、`--wb-control-padding-x*` 和 `--radius-control*` 档位
- 背景使用 `--wb-input`，描边使用 `--wb-border-control`，主文字使用 `--wb-text`，placeholder 使用 `--wb-sub-dim`
- 下拉箭头由 `.wb-select` 通过 CSS mask 内置，颜色使用 `--wb-sub` / 可覆盖的 `--wb-select-arrow-color`，不依赖业务项目图标资源
- 单选与复选框沿用系统原生控件，只通过 `accent-color` 使用 `--wb-primary`，不重绘边框、圆点或对勾；禁用状态降低透明度
- 焦点轮廓沿用全局 `:focus-visible`；禁用状态降低透明度；`aria-invalid="true"` 使用危险色描边
- 不在页面中另写输入框高度、焦点环、错误描边或下拉箭头特例
- 参数与配置信息展示使用 `.wb-kv-list` / `.wb-kv-row`，左侧显示标题和 key 说明，右侧等宽显示值；空值使用 `.wb-kv-empty`，长值单行截断
- KV 宽度默认自适应父容器，可通过 `--wb-kv-columns` 或 `--wb-kv-key-width` / `--wb-kv-value-width` 自定义；窄屏自动堆叠为单列

- 控件由表面原语、结构和行为控制器组合而成，完整构成见 [控件构成](./composition.md)
- Card 只负责表面；Modal 与浮层 Card 复用 Card 表面，但分别保留自己的布局、定位、关闭和焦点行为
- Tooltip 使用独立的小型信息表面，不承载 Card 内容；Card 只能是静态元素或点击打开的浮层
- Modal / 浮层 Card / Toast / Tooltip 等浮层使用语义阴影；普通卡片默认无外框、无阴影，需要时显式使用表面修饰
- 控件在页面、卡片和弹窗内保持自身尺寸圆角，不因外层容器改变
- 顶栏、页脚、弹窗 body 和 Card 内容都由项目传入，库只提供结构、样式和交互
- 顶栏布局按桌面工具栏思路组织，具体 API 见 [组件与模块 API](./components.md)

## 长按确认

- 危险操作可直接给已有按钮等元素附加长按确认：`bindHoldConfirm()` 自动添加 `.wb-hold-confirm`，不要求额外子元素
- 短按进入待确认状态，持续按住填充进度，完成后触发回调；默认长按时长 `1500ms`
- 状态通过 `data-wb-hold-state` 暴露，待确认和按住时文字使用 `--wb-primary`，进度由 `.wb-hold-confirm::before` 通过 `--wb-hold-progress` 绘制
- 支持指针、键盘 Space / Enter、移出/取消/失焦复位，并通过 `exclusive` 支持多个长按按钮互斥
- 填充背景默认使用危险色低透明度混合，可通过 `--wb-hold-fill-bg` 覆盖；减少动效时移除填充过渡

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
- Lightbox 宽屏使用右侧信息侧栏，窄屏使用底部信息区域；窄屏信息超出基准高度时滚动整个内容区，关闭按钮分别位于右上角和底部区域右上角；图片居中与缩放边界按图片舞台计算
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
