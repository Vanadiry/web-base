# web-base

`@vanadiry/web-base` 是从 vSoft 抽取的公共前端基础层，提供与具体框架无关的主题、多语言、Toast、Modal、进度面板、图片预览、链接/许可弹窗和基础样式。

## 快速开始

```bash
# 本地路径引入（先在 web-base 中 pnpm run build）
pnpm add file:../web-base

# 或 Push 到 GitHub 后通过 Git 引入
pnpm add git+ssh://git@github.com/Vanadiry/web-base.git
```

```ts
import "@vanadiry/web-base/style.css";
import { configure, initTheme, initI18n } from "@vanadiry/web-base";

configure({
  locale: "zh-CN",
  localeBase: "/locales",
  assetsBase: "/assets",
  icons: {
    close: "svg/close.svg"
  }
});

initTheme();
initI18n();
```

## 文档

- [文档索引](./docs/index.md)
- [快速开始与接入](./docs/getting-started.md)
- [设计与视觉规范](./docs/design.md)
- [控件构成](./docs/composition.md)
- [配置项](./docs/config.md)
- [主题与设计变量](./docs/theme.md)
- [多语言](./docs/i18n.md)
- [组件与模块 API](./docs/components.md)
- [样式说明](./docs/styles.md)
- [工具函数](./docs/utilities.md)

## Demo 与测试

```bash
pnpm dev   # 构建并启动 Vite，自动打开 /demo/index.html
pnpm test
```

## 贡献和许可

本仓库内容使用 [GNU Affero General Public License v3.0](LICENSE) 许可（AGPL-3.0-only），为 web-base 提交的贡献内容默认以相同协议发布。  

Copyright (C) 2026 Vanadiry
