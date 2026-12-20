import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { IconName } from '../components/Icon';
import { LOCAL_TOOLS, type ToolboxCategoryId } from '../toolbox/registry';
import type { PageProps } from '../types/hub';

/**
 * ============================================================
 *  泊舟 · 工具目录（所有「工具」的唯一来源）
 * ============================================================
 *  分类按「处理的对象」划分，而不是按技术划分：
 *  AI 抠图属于「图像」，OCR 属于「文档」，字幕翻译属于「音视频」。
 *  AI 只是工具上的一个标记（kind: 'ai'），不单独成区。
 *
 *  三种工具：
 *   - local：纯浏览器本地工具，界面在 src/toolbox/panels/ 中，按 panel 分组懒加载
 *   - page ：拥有完整独立页面的工具（如 JSON 工作台），page 指向页面组件
 *   - ai   ：AI 能力，上线前 status 为 'soon'，上线后补 page 即可
 *
 *  新增工具：在 EXTRA_TOOLS 追加一条（或在 toolbox/registry.ts 追加本地工具并在
 *  LOCAL_CAT 中指定分类），目录页、详情页、侧栏计数、⌘K 搜索会自动更新。
 * ============================================================
 */

export type ToolCatId = 'text' | 'doc' | 'image' | 'media' | 'dev' | 'crypto' | 'net' | 'calc' | 'ref';

export interface ToolCategory {
  id: ToolCatId;
  label: string;
  en: string;
  icon: IconName;
  /** 分类色，只用于图标底色 */
  color: string;
  desc: string;
}

export const TOOL_CATS: ToolCategory[] = [
  { id: 'image', label: '图像', en: 'Image', icon: 'image', color: '#f2809a', desc: '抠图、压缩、格式、水印、图标与签名' },
  { id: 'doc', label: '文档与 PDF', en: 'Document', icon: 'file', color: '#f0b45c', desc: 'PDF 处理、文字识别、公式识别、字帖' },
  { id: 'text', label: '文本', en: 'Text', icon: 'pen', color: '#74a7ff', desc: '写作、对比、统计、Markdown 与提词' },
  { id: 'media', label: '音视频', en: 'Media', icon: 'captions', color: '#b892f5', desc: '字幕转换与翻译、节拍器、调音' },
  { id: 'dev', label: '开发', en: 'Developer', icon: 'code', color: '#34d1bb', desc: 'JSON、正则、时间戳、格式化、代码生成' },
  { id: 'crypto', label: '编码与加密', en: 'Encoding', icon: 'key', color: '#5ec8e8', desc: '编解码、Hash、进制、文件头识别' },
  { id: 'net', label: '网络', en: 'Network', icon: 'globe', color: '#8fa2ff', desc: '链接解析、WebSocket、子网、种子文件' },
  { id: 'calc', label: '计算', en: 'Calculate', icon: 'calc', color: '#9fd46b', desc: '科学计算、个税、房贷、单位与日期' },
  { id: 'ref', label: '生活与速查', en: 'Reference', icon: 'book', color: '#a8b4c6', desc: '计时、称谓、元素周期表、各类速查表' }
];

export type ToolKind = 'local' | 'page' | 'ai';

export interface ToolEntry {
  id: string;
  name: string;
  desc: string;
  cat: ToolCatId;
  /** 两字母代号 */
  ic: string;
  kind: ToolKind;
  status: 'live' | 'soon';
  keywords: string;
  /** local 工具所在的面板分组 */
  panel?: ToolboxCategoryId;
  /** page / ai 工具的独立页面 */
  page?: LazyExoticComponent<ComponentType<PageProps>>;
  /**
   * page 的呈现方式：full 页面自带页头与布局；stage 放进统一的工具详情模板（页头 + 工具区 + 右栏）
   */
  layout?: 'full' | 'stage';
  /** 运行位置：browser 浏览器本地（默认）；cloud 需要服务端 */
  runtime?: 'browser' | 'cloud';
  /** 模型与开源协议说明，显示在右栏 */
  credit?: { label: string; url: string }[];
  /** 新上线标记 */
  isNew?: boolean;
}

const named = <K extends string>(loader: () => Promise<Record<K, ComponentType<PageProps>>>, key: K) =>
  lazy(() => loader().then((m) => ({ default: m[key] })));

/** 57 项本地工具的分类映射 */
const LOCAL_CAT: Record<string, ToolCatId> = {
  regex: 'dev', timestamp: 'dev', crontab: 'dev', yaml: 'dev', xml: 'dev', 'code-fmt': 'dev', curl: 'dev', uuid: 'dev', 'ascii-table': 'dev',
  diff: 'text', markdown: 'text', wordcount: 'text', teleprompter: 'text', danmu: 'text', 'ascii-art': 'text',
  'pdf-tools': 'doc', renamer: 'doc', gridpaper: 'doc',
  subtitle: 'media', metronome: 'media', tuner: 'media',
  encdec: 'crypto', filehash: 'crypto', hexconvert: 'crypto', hexstr: 'crypto', morse: 'crypto', magicbytes: 'crypto',
  wstester: 'net', cidr: 'net', torrent: 'net',
  color: 'image', qrcode: 'image', 'img-convert': 'image', 'img-base64': 'image', watermark: 'image', 'img-studio': 'image', 'icon-gen': 'image', signature: 'image', whiteboard: 'image',
  calc: 'calc', datecalc: 'calc', tax: 'calc', loan: 'calc', coordinate: 'calc', unit: 'calc', daxie: 'calc', boxsize: 'calc',
  timer: 'ref', 'random-fun': 'ref', relationship: 'ref', periodic: 'ref', linux: 'ref', symbols: 'ref', specs: 'ref', atlas: 'ref', 'blood-zodiac': 'ref', 'font-pronounce': 'ref'
};

const EXTRA_TOOLS: ToolEntry[] = [
  // —— 独立页面工具 ——
  {
    id: 'json', name: 'JSON 工作台', desc: '格式化、压缩、语法校验，自动推导 TypeScript 类型', cat: 'dev', ic: '{}', kind: 'page', status: 'live',
    keywords: 'json 格式化 压缩 校验 typescript interface', page: named(() => import('../pages/JsonToolPage'), 'JsonToolPage')
  },
  {
    id: 'url-parser', name: '下载链接解析', desc: '迅雷 / 快车 / 旋风链解码，Magnet 与 URL 参数拆解', cat: 'net', ic: 'DL', kind: 'page', status: 'live',
    keywords: 'thunder magnet url 下载 解析 迅雷 测速', page: named(() => import('../pages/UrlParserPage'), 'UrlParserPage')
  },
  // —— AI（规划中） ——
  { id: 'cutout', name: 'AI 抠图', desc: '一键去除背景，证件照换底，商品白底图', cat: 'image', ic: 'CO', kind: 'ai', status: 'soon', runtime: 'cloud', keywords: 'cutout 抠图 去背景 remove bg 证件照' },
  { id: 'upscaler', name: '图片高清放大', desc: 'AI 将图片放大 2–4 倍，修复模糊与噪点', cat: 'image', ic: 'UP', kind: 'ai', status: 'soon', keywords: 'upscaler 超分 放大 高清' },
  {
    id: 'ocr', name: '图片文字识别', desc: '截图、照片中的中英日文字提取为可编辑文本，在浏览器本地运行', cat: 'doc', ic: 'OC', kind: 'ai', status: 'live', isNew: true,
    keywords: 'ocr 文字识别 图片转文字 paddleocr 截图', layout: 'stage', runtime: 'browser',
    page: named(() => import('../pages/ai/OcrTool'), 'OcrTool'),
    credit: [
      { label: 'PaddleOCR.js · Apache-2.0', url: 'https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js' }
    ]
  },
  {
    id: 'latexocr', name: '公式识别', desc: '数学公式图片转 LaTeX，实时预览，在浏览器本地运行', cat: 'doc', ic: 'LX', kind: 'ai', status: 'live', isNew: true,
    keywords: 'latex ocr 公式 识别 mathpix pix2text', layout: 'stage', runtime: 'browser',
    page: named(() => import('../pages/ai/LatexOcrTool'), 'LatexOcrTool'),
    credit: [
      { label: 'Pix2Text MFR 1.5 · MIT', url: 'https://huggingface.co/breezedeus/pix2text-mfr-1.5' },
      { label: 'pix2text-mfr-web · MIT', url: 'https://github.com/Mapaor/pix2text-mfr-web' }
    ]
  },
  { id: 'writer', name: 'AI 写作', desc: '小红书、公众号、朋友圈文案，润色与改写', cat: 'text', ic: 'WR', kind: 'ai', status: 'soon', keywords: 'writer 写作 文案 润色 改写' },
  { id: 'subtitletranslator', name: '字幕翻译', desc: 'SRT / ASS 字幕批量翻译，保留时间轴', cat: 'media', ic: 'ST', kind: 'ai', status: 'soon', keywords: 'subtitle 字幕 翻译 srt ass' },
  { id: 'genui', name: 'AI 生成 UI', desc: '一句话描述生成 Tailwind 页面代码', cat: 'dev', ic: 'UI', kind: 'ai', status: 'soon', keywords: 'genui ui 生成 tailwind 页面 代码' }
];

export const TOOLS: ToolEntry[] = [
  ...LOCAL_TOOLS.map<ToolEntry>((t) => ({
    id: t.id,
    name: t.name,
    desc: t.desc,
    cat: LOCAL_CAT[t.id] ?? 'ref',
    ic: t.ic,
    kind: 'local',
    status: 'live',
    keywords: t.keywords,
    panel: t.cat
  })),
  ...EXTRA_TOOLS
];

export const findTool = (id?: string) => TOOLS.find((t) => t.id === id);
export const findToolCat = (id?: string) => TOOL_CATS.find((c) => c.id === id);
export const toolsIn = (cat: ToolCatId) => {
  const list = TOOLS.filter((t) => t.cat === cat);
  // 已上线在前，规划中在后
  return [...list.filter((t) => t.status === 'live'), ...list.filter((t) => t.status === 'soon')];
};

export const KIND_LABEL: Record<ToolKind, string> = { local: '本地', page: '本地', ai: 'AI' };
