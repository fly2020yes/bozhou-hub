# 泊舟 · 工具库 (Bozhou Hub)

> **以码为舟 · 以心为灯** — 让技术靠岸，让生活有温度  
> 泊舟软件开发工作室（BOZHOU SOFTWARE STUDIO）个人全能本地工具与资源聚合站。

## 特性亮点

- **100% 纯前端本地运行**：零后端依赖，支持完全静态部署，PDF、哈希、加解密、图像处理均在浏览器本地完成，数据不上传服务器。
- **62 项内置本地工具**：
  - **5 个专属工作台**：简谱排版与试听 (`#/jianpu`)、网页休闲小游戏 (`#/games`)、日常羊毛清单 (`#/deals`)、JSON 格式化与结构树 (`#/json`)、下载链接 / 磁力 / 网盘 URL 解析 (`#/url-parser`)。
  - **57 项全能本地工具箱 (`#/toolbox`)**：按 7 大分类按需懒加载——开发与代码 (12)、编码与加密 (7)、文本与 PDF (9)、图像与设计 (9)、数学与计算 (8)、音乐与生活 (5)、速查百科表 (7)。
- **资源聚合与备份**：支持分类筛选、`⌘K` 全局聚合检索（同时检索资源卡片与 57 项本地子工具）、书签置顶、`PRIVATE` 私密收纳模式，以及 JSON 配置导入/导出备份。
- **墨夜青瓷设计体系**：低眩光护眼深色配色，柔和星光、青瓷水波与孤舟水印背景层次。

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
├── public/                 # 品牌图标与矢量水印
├── src/
│   ├── components/         # 通用框架外壳与导航 (AppShell 等)
│   ├── data/               # 首页资源目录与内置示例数据
│   ├── pages/              # 主页、5 个专属工作台与 ToolboxPage
│   ├── styles/             # 墨夜青瓷设计 Token (bozhou.css) 与应用样式 (app.css)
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
