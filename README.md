# web-base

vSoft 的公共前端基础层。

## 配置

```ts
import { configure } from "@vanadiry/web-base";

configure({
  locale: "zh-CN",
  localeBase: "/locales",
  assetsBase: "/assets",
  icons: {
    close: "/assets/svg/close.svg"
  },
  theme: {
    defaultMode: "auto",
    defaultColor: "default"
  },
  toast: {
    maxVisible: 5,
    defaultDuration: 5000
  },
  zIndex: {
    toast: 300,
    modal: 400,
    lightbox: 400
  }
});
```

## 贡献和许可

本仓库内容使用 [GNU Affero General Public License v3.0](LICENSE) 许可（AGPL-3.0-only），为 web-base 提交的贡献内容默认以相同协议发布。  

Copyright (C) 2026 Vanadiry
