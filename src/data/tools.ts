import type { CategoryDef, ToolItem } from '../types/hub';

export const CATEGORIES: CategoryDef[] = [
  { id: 'all', label: '全部工具', code: 'ALL' },
  { id: 'common', label: '常用效率', code: 'TOOLS' },
  { id: 'media', label: '简谱与媒体', code: 'MEDIA' },
  { id: 'netdisk', label: '网盘与下载', code: 'CLOUD' },
  { id: 'deals', label: '常见羊毛', code: 'DEALS' },
  { id: 'games', label: '网页小游戏', code: 'GAMES' },
  { id: 'private', label: '私藏资源', code: 'PRIVATE', privateOnly: true }
];

/**
 * 泊舟 · 工具库内置注册表
 * 新增工具只需追加一项；route 指向内置工作台，url 指向外部书签（新标签页打开）。
 */
export const DEFAULT_TOOLS: ToolItem[] = [
  {
    id: 'tb',
    ic: 'TB',
    name: '全能本地工具箱 (57 项)',
    desc: '对标 tool.lu 全量可本地化工具：正则、时间戳、Cron、Diff、YAML/XML、加解密/Hash、PDF合拆、二维码、图片压缩水印、个税房贷、节拍器与速查表。',
    cat: 'common',
    catLabel: '常用效率',
    badge: '57 内置',
    badgeTone: 'jade',
    hot: true,
    route: 'toolbox',
    actionText: '进入工具箱'
  },
  {
    id: 'jp',
    ic: 'JP',
    name: '简谱工作台',
    desc: '内置简谱编排与 Web Audio 合成器试听，支持音色切换、调号移调、BPM 调节与谱面导出。',
    cat: 'media',
    catLabel: '简谱与媒体',
    badge: '内置',
    badgeTone: 'jade',
    hot: true,
    route: 'jianpu',
    actionText: '进入工作台'
  },
  {
    id: '2k',
    ic: '2K',
    name: '网页小游戏中心',
    desc: '内置 2048（墨夜青瓷版）与经典 9×9 扫雷，支持键盘/触控、本地最高分记录与撤销。',
    cat: 'games',
    catLabel: '网页小游戏',
    badge: '内置',
    badgeTone: 'jade',
    hot: true,
    route: 'games',
    actionText: '立即游玩'
  },
  {
    id: 'ym',
    ic: 'YM',
    name: '常见羊毛 · 精选清单',
    desc: '每日生活外卖隐藏满减、银行立减金与 Cloudflare / Vercel 开发者免费额度汇总。',
    cat: 'deals',
    catLabel: '常见羊毛',
    badge: '内置',
    badgeTone: 'jade',
    route: 'deals',
    actionText: '打开清单'
  },
  {
    id: 'json',
    ic: '{}',
    name: 'JSON 格式化与 TS 生成',
    desc: '本地即时格式化、压缩、语法校验与 TypeScript Interface 自动推导，数据不上传服务器。',
    cat: 'common',
    catLabel: '常用效率',
    badge: '内置',
    badgeTone: 'jade',
    route: 'json',
    actionText: '打开工具'
  },
  {
    id: 'dl',
    ic: 'DL',
    name: '下载链接解析与测速',
    desc: '迅雷/快车/旋风加密链解码、URL Query 拆解、Magnet 磁力信息查看与标准测速测试包。',
    cat: 'netdisk',
    catLabel: '网盘与下载',
    badge: '内置',
    badgeTone: 'jade',
    route: 'url-parser',
    actionText: '打开解析器'
  },
  {
    id: 'pdf',
    ic: 'PD',
    name: '本地 PDF 工具箱 (合/拆/图转/页码)',
    desc: '纯浏览器离线处理 PDF 合并、按页提取拆分、图片转 PDF、添加页码与旋转，文件不离开本机。',
    cat: 'common',
    catLabel: '常用效率',
    badge: '内置',
    badgeTone: 'jade',
    route: 'toolbox',
    subToolId: 'pdf-tools',
    actionText: '打开 PDF 工具'
  },
  {
    id: 'short',
    ic: 'QR',
    name: '二维码 & 条形码本地生成',
    desc: '纯本地生成高清 PNG/SVG 二维码（自定义容错率与配色）以及标准 Code128 条形码。',
    cat: 'common',
    catLabel: '常用效率',
    badge: '内置',
    badgeTone: 'jade',
    route: 'toolbox',
    subToolId: 'qrcode',
    actionText: '生成二维码'
  },
  {
    id: 'latex',
    ic: 'TX',
    name: 'LaTeX 公式在线编辑',
    desc: '实时渲染数学与物理公式，一键导出 SVG / PNG 或复制 Markdown 片段。',
    cat: 'common',
    catLabel: '常用效率',
    url: 'https://www.latexlive.com/',
    actionText: '打开外链'
  },
  {
    id: 'emoji',
    ic: 'EM',
    name: 'Emoji 符号与颜文字库',
    desc: '按语义检索 Unicode Emoji 与常用排版符号，点击即复制。',
    cat: 'common',
    catLabel: '常用效率',
    url: 'https://emojipedia.org/',
    actionText: '打开外链'
  },
  {
    id: 'audio',
    ic: 'AU',
    name: '音频在线裁剪 (AudioTrimmer)',
    desc: '浏览器端快速截取伴奏片段、淡入淡出与常见音频格式转换。',
    cat: 'media',
    catLabel: '简谱与媒体',
    url: 'https://audiotrimmer.com/cn/',
    actionText: '打开外链'
  },
  {
    id: 'img',
    ic: 'IM',
    name: '以图搜图与画质去水印',
    desc: '多引擎图片溯源、动漫截帧识番（Trace.moe）与轻量图片消除工具。',
    cat: 'media',
    catLabel: '简谱与媒体',
    url: 'https://trace.moe/',
    actionText: '打开外链'
  },
  {
    id: 'dm',
    ic: 'DM',
    name: '动漫追番与排期表 (Bangumi)',
    desc: '新番放送时间表、评分索引、条目标记与番剧档案查阅。',
    cat: 'media',
    catLabel: '简谱与媒体',
    url: 'https://bgm.tv/calendar',
    actionText: '打开外链'
  },
  {
    id: 'wp',
    ic: 'WP',
    name: '网盘资源与公开分享索引',
    desc: '常用网盘公开资料聚合检索与学习文档备忘书签入口。',
    cat: 'netdisk',
    catLabel: '网盘与下载',
    url: 'https://pan.quark.cn/',
    actionText: '打开外链'
  },
  {
    id: 'bk',
    ic: 'BK',
    name: '电子书与开源文献检索',
    desc: '私藏书源、开源技术教材与学术 PDF 检索书签目录。',
    cat: 'private',
    catLabel: '私藏资源',
    badge: 'PRIVATE',
    badgeTone: 'info',
    priv: true,
    url: 'https://annas-archive.org/',
    actionText: '私密外链'
  },
  {
    id: 'cl',
    ic: 'CL',
    name: 'Global SMS 临时接码',
    desc: '海外临时接码与测试账号注册辅助，仅用于个人开发环境调试。',
    cat: 'private',
    catLabel: '私藏资源',
    badge: 'PRIVATE',
    badgeTone: 'info',
    priv: true,
    url: 'https://sms-activate.org/',
    actionText: '私密外链'
  },
  {
    id: 'md',
    ic: 'MD',
    name: 'GMGN.AI 与个人书签夹',
    desc: '链上行情看板、影视收藏与个人高频私密工作台快速跳转。',
    cat: 'private',
    catLabel: '私藏资源',
    badge: 'PRIVATE',
    badgeTone: 'info',
    priv: true,
    url: 'https://gmgn.ai/',
    actionText: '私密外链'
  }
];
