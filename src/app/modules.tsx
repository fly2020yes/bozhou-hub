import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { IconName } from '../components/Icon';
import type { PageProps } from '../types/hub';

/**
 * ============================================================
 *  泊舟 · 模块注册表（站点唯一的信息架构来源）
 * ============================================================
 *  侧栏导航、首页模块卡、⌘K 命令面板、面包屑都从这里自动生成。
 *
 *  新增一个页面只需三步：
 *   1. 在 src/pages/ 下新建页面组件（默认导出，接收 PageProps），
 *      外层用 <Page>/<PageHeader>/<Panel> 组件搭建，样式自动统一。
 *   2. 在下方 MODULES 中追加一条：id 即路由（#/<id>），
 *      section 决定它出现在哪个分组，icon 取自 components/Icon.tsx。
 *   3. 填上 page: lazy(() => import('../pages/XxxPage'))，status 改为 'live'。
 *  未写 page 或 status 为 'soon' 的模块会显示统一的「规划中」页面。
 * ============================================================
 */

export type SectionId = 'tools' | 'ai' | 'info' | 'fun';

export interface SectionDef {
  id: SectionId;
  label: string;
  en: string;
  /** 分组强调色（仅用于图标底色与小面积点缀） */
  tone: 'jade' | 'blue' | 'amber' | 'rose';
  desc: string;
}

export const SECTIONS: SectionDef[] = [
  { id: 'tools', label: '开发与效率', en: 'Tools', tone: 'jade', desc: '纯浏览器本地运行，数据不出本机' },
  { id: 'ai', label: 'AI 实验室', en: 'AI Lab', tone: 'blue', desc: '图像、文字与字幕的智能处理' },
  { id: 'info', label: '资讯与生活', en: 'Feeds', tone: 'amber', desc: '热点、行情与日常羊毛' },
  { id: 'fun', label: '创作与娱乐', en: 'Studio', tone: 'rose', desc: '简谱创作与休闲小游戏' }
];

export type ModuleStatus = 'live' | 'beta' | 'soon';

export interface ModuleDef {
  /** 路由 id：页面地址为 #/<id> */
  id: string;
  title: string;
  /** 一句话说明，首页卡片与命令面板使用 */
  desc: string;
  section: SectionId;
  icon: IconName;
  status: ModuleStatus;
  keywords?: string;
  /** 页面右上角的小标记，如「57 项」 */
  meta?: string;
  page?: LazyExoticComponent<ComponentType<PageProps>>;
}

const named = <K extends string>(loader: () => Promise<Record<K, ComponentType<PageProps>>>, key: K) =>
  lazy(() => loader().then((m) => ({ default: m[key] })));

export const MODULES: ModuleDef[] = [
  // —— 开发与效率 ——
  {
    id: 'toolbox',
    title: '本地工具箱',
    desc: '正则、时间戳、加解密、PDF、二维码、图片处理等 57 项离线工具',
    section: 'tools',
    icon: 'toolbox',
    status: 'live',
    meta: '57 项',
    keywords: 'toolbox 工具箱 本地 离线 tool.lu'
  },
  {
    id: 'json',
    title: 'JSON 工作台',
    desc: '格式化、压缩、语法校验，自动推导 TypeScript 类型',
    section: 'tools',
    icon: 'braces',
    status: 'live',
    keywords: 'json 格式化 压缩 typescript interface',
    page: named(() => import('../pages/JsonToolPage'), 'JsonToolPage')
  },
  {
    id: 'url-parser',
    title: '链接解析',
    desc: '迅雷 / 快车 / 旋风链解码，Magnet 与 URL 参数拆解，测速文件',
    section: 'tools',
    icon: 'link',
    status: 'live',
    keywords: 'thunder magnet url 下载 解析 测速',
    page: named(() => import('../pages/UrlParserPage'), 'UrlParserPage')
  },

  // —— AI 实验室（规划中） ——
  { id: 'cutout', title: 'AI 抠图', desc: '一键去除背景，输出透明 PNG', section: 'ai', icon: 'scissors', status: 'soon', keywords: 'cutout 抠图 去背景 remove bg' },
  { id: 'upscaler', title: '图片超分', desc: '2× / 4× 无损放大，修复模糊与噪点', section: 'ai', icon: 'upscale', status: 'soon', keywords: 'upscaler 超分 放大 高清' },
  { id: 'ocr', title: 'OCR 文字识别', desc: '截图、照片、PDF 中的中英文提取', section: 'ai', icon: 'scan', status: 'soon', keywords: 'ocr 文字识别 截图' },
  { id: 'latexocr', title: '公式识别', desc: '公式图片转 LaTeX，可直接复制', section: 'ai', icon: 'sigma', status: 'soon', keywords: 'latex ocr 公式 识别 mathpix' },
  { id: 'genui', title: 'AI 生成 UI', desc: '用一句话描述生成可运行的界面代码', section: 'ai', icon: 'layout', status: 'soon', keywords: 'genui ui 生成 界面 代码' },
  { id: 'writer', title: 'AI 写作', desc: '润色、扩写、改写与多风格成稿', section: 'ai', icon: 'pen', status: 'soon', keywords: 'writer 写作 润色 文案' },
  { id: 'subtitletranslator', title: '字幕翻译', desc: 'SRT / ASS 字幕批量翻译与时间轴校对', section: 'ai', icon: 'captions', status: 'soon', keywords: 'subtitle 字幕 翻译 srt ass' },

  // —— 资讯与生活 ——
  { id: 'news', title: '热点新闻', desc: '多源热榜聚合，按领域订阅', section: 'info', icon: 'news', status: 'soon', keywords: 'news 新闻 热榜 热点' },
  { id: 'stocks', title: '股票行情', desc: '自选股、指数与涨跌概览', section: 'info', icon: 'trend', status: 'soon', keywords: 'stock 股票 行情 自选 指数' },
  {
    id: 'deals',
    title: '羊毛清单',
    desc: '开发者免费额度与日常满减，支持备忘与一键复制',
    section: 'info',
    icon: 'gift',
    status: 'live',
    keywords: 'deals 羊毛 优惠 免费额度 满减',
    page: named(() => import('../pages/DealsPage'), 'DealsPage')
  },

  // —— 创作与娱乐 ——
  {
    id: 'jianpu',
    title: '简谱工作台',
    desc: '数字简谱排版、移调与 Web Audio 试听',
    section: 'fun',
    icon: 'music',
    status: 'live',
    keywords: 'jianpu 简谱 乐谱 试听 移调',
    page: named(() => import('../pages/JianpuPage'), 'JianpuPage')
  },
  {
    id: 'games',
    title: '小游戏',
    desc: '2048 与经典扫雷，本地记录最高分',
    section: 'fun',
    icon: 'gamepad',
    status: 'live',
    keywords: 'games 2048 扫雷 游戏',
    page: named(() => import('../pages/GamesPage'), 'GamesPage')
  }
];

export const findModule = (id?: string) => MODULES.find((m) => m.id === id);
export const sectionOf = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
export const modulesIn = (id: SectionId) => MODULES.filter((m) => m.section === id);
