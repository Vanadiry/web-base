# web-base 文档

> 本文由AI生成。

`@vanadiry/web-base` 是从 vSoft 抽取的公共前端基础层，提供框架无关的 DOM 组件、主题、多语言和基础样式。默认主题为简洁的黑白灰。

## 文档导航

- [快速开始与接入](./getting-started.md)
- [设计与视觉规范](./design.md)
- [控件构成](./composition.md)
- [组件与模块 API](./components.md)
- [样式说明](./styles.md)
- [主题与设计变量](./theme.md)
- [配置项](./config.md)
- [多语言](./i18n.md)
- [工具函数](./utilities.md)

## 模块总览

| 模块 | 来源文件 | 说明 |
| --- | --- | --- |
| 配置 | `src/config.ts` | 项目级配置、默认配置、样式开关同步 |
| 浮层层级 | `src/layers.ts` | 动态 z-index 计算、任意元素标记与释放 |
| 工具 | `src/utils.ts` | HTML 转义、URL 校验、剪贴板、减少动效 |
| 图标 | `src/icons.ts` | SVG 图标路径解析 |
| 主题 | `src/theme.ts` | 深浅色模式、主题色切换与持久化 |
| 多语言 | `src/i18n.ts`、`src/i18n-keys.ts` | 语言文件加载、展开、插值、内置 key 清单 |
| Modal | `src/modal.ts` | 通用弹窗、确认弹窗、滚动锁定、焦点辅助 |
| Toast | `src/toast.ts` | 右下角通知、堆叠、合并、进度、倒计时、状态切换 |
| 链接 | `src/links.ts` | 复制反馈、外部链接弹窗、协议校验 |
| 遮罩 | `src/overlay.ts` | 按钮和媒体表面的遮罩层辅助 |
| 折叠项 | `src/disclosure.ts` | 可折叠行 HTML、展开收起与交互绑定 |
| 页脚 | `src/footer.ts` | 标题、说明文本、元信息行和文字操作 |
| 卡片 | `src/card.ts` | 通用卡片、行式卡片、文本卡片、文本高亮与 `textBox` 兼容辅助 |
| 浮层 | `src/floating.ts` | Tooltip 悬浮与固定实例、点击打开的浮层 Card、定位动画和关闭策略 |
| 许可 | `src/licenses.ts` | 第三方许可数据加载与折叠弹窗 |
| Lightbox | `src/lightbox.ts` | 图片预览、缩放、拖拽、双指缩放、侧栏/底部信息 |
| 加载条 | `src/loading.ts` | 顶部加载条与并发计数 |
| 顶栏 | `src/topbar.ts` | 窄屏菜单开合、矮屏顶栏收起与恢复 |
| Tooltip | `src/tooltip.ts` | 提示内容块与 `showTooltip` / `pinTooltip` 兼容接口 |
| Switch | `src/switch.ts` | 通用开关 HTML 与圆角配置 |
| Slider | `src/slider.ts` | range 滑动条 HTML、填充进度同步与事件绑定 |
| 滚动区域 | `src/scroll-area.ts` | 独立滚动容器 class / DOM 创建辅助 |
| 小标题 | `src/section-title.ts` | 主题色竖条小标题 class / HTML 辅助 |
| 长按确认 | `src/hold-confirm.ts` | 短按待确认、长按进度填充、互斥复位与回调 |
| 进度面板 | `src/progress.ts` | 独占 / 半独占进度界面 |
| 样式 | `src/styles/*` | 主题变量、基础布局、通用组件样式 |
