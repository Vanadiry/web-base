# 快速开始与接入

> 本文由AI生成。

## 环境要求

- Node.js `^20.19.0` 或 `>=22.12.0`
- pnpm（仓库使用 pnpm 12）

## 构建与测试

```bash
cd web-base
pnpm install
pnpm run build
pnpm test
```

构建会生成：

- `dist/index.js`：ESM 入口
- `dist/index.d.ts`：TypeScript 类型
- `dist/style.css`：主题变量、基础样式、组件样式与内部 Tailwind 工具类

`web-base` 目前不发布 npm，`private: true`，通过本地路径或 Git 依赖引入。

## 引入方式

### 本地路径

先在 `web-base` 目录执行 `pnpm run build`，然后在项目里：

```bash
pnpm add file:../web-base
```

### Git 依赖

Push 到 GitHub 后：

```bash
pnpm add git+ssh://git@github.com/Vanadiry/web-base.git
```

## 样式入口

在应用入口引入一次：

```ts
import "@vanadiry/web-base/style.css";
```

样式包含默认黑白灰主题、粉色主题、葱绿主题、基础布局、组件样式和设计变量。项目可以在自己的 CSS 中继续覆盖 `--wb-*` 变量，或通过 `configure()` 的 `style` 配置开关关闭不需要的全局行为。

## 初始化示例

```ts
import "@vanadiry/web-base/style.css";
import {
  configure,
  initTheme,
  initI18n,
  initLoadBar,
  initTopbarBehavior
} from "@vanadiry/web-base";

configure({
  locale: "zh-CN",
  localeBase: "/locales",
  assetsBase: "/assets",
  icons: {
    close: "svg/close.svg"
  },
  theme: {
    defaultMode: "auto",
    defaultColor: "default"
  },
  toast: {
    maxVisible: 100,
    defaultDuration: 5000
  },
  zIndex: {
    toast: 300,
    progress: 250,
    modal: 400,
    lightbox: 400,
    tooltip: 200
  }
});

initLoadBar();
initTheme();
initI18n();

// 仅在页面使用约定的顶栏结构时调用
initTopbarBehavior();
```

## 推荐的页面骨架

`base.css` 提供了一套可选的 `app-shell` 布局约定：

```html
<body class="app-shell">
  <header id="topbar"><!-- 顶栏内容 --></header>
  <main id="page-scroll"><!-- 页面内容 --></main>
</body>
```

- `body.app-shell`：限制为视口高度，顶栏不占滚动条宽度
- `#topbar`：默认顶栏，固定不参与滚动
- `.wb-topbar` / `[data-wb-topbar]`：可重复使用的顶栏容器，多个顶栏都固定不参与滚动
- `#page-scroll`：剩余高度的滚动容器
- `--topbar-h`：顶栏总高度，默认 `46px`，供 Toast 最大高度和半独占进度面板使用；多个顶栏时由项目按总高度设置

半独占进度面板的 `mode: "topbar"` 默认以 `#page-scroll` 为 inert 内容区，并在顶栏下方开始覆盖；顶部偏移可通过 `topOffset` 覆盖，内容区可通过 `inertTarget` 覆盖。

## 框架集成

`web-base` 的核心是原生 DOM / Web API 和 CSS，不依赖具体框架。在框架中接入时注意：

- 在挂载后的生命周期中调用 `initTheme()`、`initI18n()` 等函数
- 在 DOM 销毁时清理自行创建的弹窗、进度面板，并视需要调用 `disposeTheme()`
- 若使用 SSR，在客户端入口执行浏览器初始化；`configure()` 中的 `applyStyleConfig()` 已对无 `document` 环境做保护
- 组件样式和自建 UI 可自由混用，不要求使用任何特定框架

### Svelte 示例

```svelte
<script>
  import { onMount } from "svelte";
  import { initTheme, initI18n, showSuccess } from "@vanadiry/web-base";

  onMount(() => {
    initTheme();
    initI18n();
  });
</script>

<button onclick={() => showSuccess("完成")}>提示</button>
```

## Demo

demo 分为四个页面：

- `demo/index.html`：主题、基础样式开关与圆角/尺寸/滚动条/Switch/滑动条/小标题等变量的滑条实时调节与预览
- `demo/controls.html`：按钮、表单输入、长按确认、卡片、折叠项、浮层卡片、Toast、Tooltip、Switch、滑动条、链接复制、加载条、加载动画、滚动区域和页脚
- `demo/overlays.html`：各类弹窗、Lightbox 和进度面板
- `demo/allinone.html`：多顶栏、嵌套卡片、固定 Tooltip 链和弹窗等组合场景

直接运行：

```bash
pnpm dev
```

会先构建库，再同时启动 Vite 开发服务器、Vite 构建监听、Tailwind 监听和 TypeScript 类型监听，并自动打开 `/demo/index.html`。修改 `src/` 或 `demo/` 后页面会自动刷新 / 热更新。

也可以手动构建后用任意静态服务器打开：`pnpm run build`，然后访问 `/demo/index.html`。
