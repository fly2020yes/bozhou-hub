# 泊舟 · 工具库 (Bozhou Hub)

> **以码为舟 · 以心为灯** — 让技术靠岸，让生活有温度  
> 泊舟软件开发工作室（BOZHOU SOFTWARE STUDIO）个人全能本地工具与资源聚合站。

## 特性亮点

- **100% 纯前端本地运行**：零后端依赖，支持完全静态部署，PDF、哈希、加解密、图像处理均在浏览器本地完成，数据不上传服务器。
- **62 项内置本地工具**：
  - **5 个专属工作台**：简谱排版与试听 (`#/jianpu`)、网页休闲小游戏 (`#/games`)、日常羊毛清单 (`#/deals`)、JSON 格式化与结构树 (`#/json`)、下载链接 / 磁力 / 网盘 URL 解析 (`#/url-parser`)。
  - **57 项全能本地工具箱 (`#/toolbox`)**：按 7 大分类按需懒加载——开发与代码 (12)、编码与加密 (7)、文本与 PDF (9)、图像与设计 (9)、数学与计算 (8)、音乐与生活 (5)、速查百科表 (7)。
- **资源聚合与备份**：支持分类筛选、`⌘K` 全局聚合检索（同时检索资源卡片与 57 项本地子工具）、书签置顶、`PRIVATE` 私密收纳模式，以及 JSON 配置导入/导出备份。
- **泊舟设计系统 v2**：统一的侧栏 + 顶栏框架、页头 / 面板组件、⌘K 全局命令面板；所有页面由 `src/app/modules.tsx` 注册表驱动，新增页面三步完成，详见 [docs/DESIGN.md](docs/DESIGN.md)。
- **浏览器端 AI**：图片文字识别（PaddleOCR.js，Apache-2.0）与公式识别（Pix2Text MFR 1.5，MIT）完全在本机运行，首次使用下载模型后由浏览器缓存。
- **扩展路线**：AI 抠图、图片超分、OCR / 公式识别、AI 生成 UI、AI 写作、字幕翻译、热点新闻、股票行情已在导航中占位（规划中）。

## 技术栈

- **框架**：React 19 + TypeScript 5.7 + Vite 6
- **本地核心库**：`pdf-lib`、`qrcode`、`js-yaml`、`marked`、Web Crypto API、Web Audio API、Canvas API

## 本地开发与构建

```bash
# 安装依赖
npm install

# 启动本地开发服务器 (http://127.0.0.1:5173)
npm run dev

# 类型检查与生产构建 (输出至 dist/)
npm run build

# 本地预览生产构建
npm run preview
```

## 目录结构

```text
bozhou-hub/
├── docs/DESIGN.md          # 设计规范与新增页面指南
├── public/                 # 品牌图标
├── src/
│   ├── app/modules.tsx     # 模块注册表：导航、首页、⌘K 搜索的唯一来源
│   ├── components/         # AppShell、CommandPalette、Icon、ui（PageHeader / Panel 等）
│   ├── data/               # 首页资源目录与内置示例数据
│   ├── pages/              # 概览、工具箱、各工作台与「规划中」占位页
│   ├── styles/             # bozhou.css 设计令牌与基础组件 · shell.css 框架 · app.css 业务组件
│   ├── toolbox/
│   │   ├── registry.ts     # 57 项本地工具注册表与关键词索引
│   │   ├── helpers.ts      # 复制、下载、图片加载等通用本地工具函数
│   │   └── panels/         # 7 大类按需懒加载工具面板
│   └── types/              # TypeScript 类型定义
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
