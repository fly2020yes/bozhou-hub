export type ToolboxCategoryId =
  | 'dev'
  | 'crypto'
  | 'text'
  | 'image'
  | 'calc'
  | 'life'
  | 'ref';

export interface ToolboxCategory {
  id: ToolboxCategoryId;
  label: string;
  short: string;
}

export interface LocalToolDef {
  id: string;
  name: string;
  ic: string;
  cat: ToolboxCategoryId;
  desc: string;
  keywords: string;
}

export const TOOLBOX_CATEGORIES: ToolboxCategory[] = [
  { id: 'dev', label: '开发与代码', short: '开发' },
  { id: 'crypto', label: '编码与加密', short: '编解码' },
  { id: 'text', label: '文本与 PDF', short: '文本/PDF' },
  { id: 'image', label: '图像与设计', short: '图像' },
  { id: 'calc', label: '数学与计算', short: '计算' },
  { id: 'life', label: '音乐与生活', short: '音乐/生活' },
  { id: 'ref', label: '速查百科表', short: '速查' }
];

export const LOCAL_TOOLS: LocalToolDef[] = [
  // ---- 1. 开发与代码 (12) ----
  {
    id: 'regex',
    name: '正则测试工具',
    ic: 'RE',
    cat: 'dev',
    desc: '实时匹配高亮、捕获分组查看、替换预览与常用正则模板。',
    keywords: 'regex 正则 表达式 匹配 替换 邮箱 手机'
  },
  {
    id: 'timestamp',
    name: '时间戳转换',
    ic: 'TS',
    cat: 'dev',
    desc: '实时秒/毫秒时间戳时钟，Unix 时间戳与本地/UTC 日期双向转换。',
    keywords: 'timestamp unix epoch 时间戳 日期 毫秒'
  },
  {
    id: 'crontab',
    name: 'Crontab 时间计算',
    ic: 'CR',
    cat: 'dev',
    desc: '解析 5 段 Cron 定时表达式并推算未来 10 次触发时间。',
    keywords: 'cron crontab 定时任务 表达式 调度'
  },
  {
    id: 'diff',
    name: '文本对比 Diff',
    ic: 'DF',
    cat: 'dev',
    desc: '行级 LCS 差异对比，清晰标注新增、删除与变更统计。',
    keywords: 'diff 对比 归并 差异 文本比较'
  },
  {
    id: 'yaml',
    name: 'YAML ⇄ JSON 工具',
    ic: 'YM',
    cat: 'dev',
    desc: 'YAML 与 JSON 双向互转、缩进格式化与语法错误检查。',
    keywords: 'yaml yml json 配置 格式化'
  },
  {
    id: 'xml',
    name: 'XML 格式化与压缩',
    ic: 'XM',
    cat: 'dev',
    desc: '本地校验 XML 结构，支持缩进美化与单行压缩。',
    keywords: 'xml 格式化 压缩 校验 节点'
  },
  {
    id: 'code-fmt',
    name: 'SQL / CSS / HTML / JS 格式化',
    ic: 'CF',
    cat: 'dev',
    desc: '本地轻量美化与压缩 SQL、CSS、HTML、JavaScript 代码。',
    keywords: 'sql css html js javascript 格式化 美化 压缩'
  },
  {
    id: 'curl',
    name: 'cURL 命令转代码',
    ic: 'CU',
    cat: 'dev',
    desc: '解析 cURL 命令一键生成 fetch、axios、Python requests 与 Go 代码。',
    keywords: 'curl fetch axios python go http 请求代码'
  },
  {
    id: 'wstester',
    name: 'WebSocket 测试工具',
    ic: 'WS',
    cat: 'dev',
    desc: '直连 ws:// / wss:// 服务，实时收发文本消息与日志追踪。',
    keywords: 'websocket ws wss 长连接 调试 测试'
  },
  {
    id: 'cidr',
    name: 'CIDR 子网计算器',
    ic: 'IP',
    cat: 'dev',
    desc: 'IPv4 CIDR 掩码解析：网段、广播地址、可用范围、通配符与主机数。',
    keywords: 'cidr ip 子网掩码 网段 网络计算'
  },
  {
    id: 'uuid',
    name: 'UUID / 随机串 / htpasswd',
    ic: 'ID',
    cat: 'dev',
    desc: '批量生成 UUID v4、密码级随机字符串与 Basic Auth / htpasswd 凭据。',
    keywords: 'uuid guid 随机字符串 密码 htpasswd basic auth'
  },
  {
    id: 'ascii-table',
    name: 'ASCII 表格 & Shield 徽章',
    ic: 'TB',
    cat: 'dev',
    desc: 'CSV/TSV 一键生成 ASCII 框线表与 Markdown 表格，附自定义 SVG 徽章生成。',
    keywords: 'ascii table markdown 表格 shield badge 徽章 svg'
  },

  // ---- 2. 编码与加密 (7) ----
  {
    id: 'encdec',
    name: '文字编解码 & AES 加密',
    ic: 'EN',
    cat: 'crypto',
    desc: 'Base64、URL、Unicode、HTML 实体、ROT13 与本地 AES-GCM 密钥加解密。',
    keywords: 'base64 url unicode html entity rot13 aes 加密 解密 编码'
  },
  {
    id: 'filehash',
    name: '文件 & 文本 Hash 计算',
    ic: 'HS',
    cat: 'crypto',
    desc: '纯本地计算 MD5、SHA-1、SHA-256、SHA-512 与 CRC32，支持拖入本地文件。',
    keywords: 'hash md5 sha1 sha256 sha512 crc32 校验和 文件指纹'
  },
  {
    id: 'hexconvert',
    name: '任意进制转换',
    ic: '2X',
    cat: 'crypto',
    desc: '2 / 8 / 10 / 16 / 32 / 36 / 62 进制大整数实时互转。',
    keywords: '进制 二进制 八进制 十进制 十六进制 hex binary'
  },
  {
    id: 'hexstr',
    name: 'Hex ⇄ 字符串 & Punycode',
    ic: 'HX',
    cat: 'crypto',
    desc: 'UTF-8 字符串与十六进制字节互转，以及国际化域名 Punycode 编解码。',
    keywords: 'hex 字符串 字节 punycode 中文域名 xn--'
  },
  {
    id: 'morse',
    name: '摩斯电码 & 音频发报',
    ic: 'MS',
    cat: 'crypto',
    desc: '英文/数字与摩斯电码互转，支持 Web Audio 嘀哒音频实时播放。',
    keywords: 'morse 摩斯 莫尔斯 电码 嘀哒'
  },
  {
    id: 'torrent',
    name: '种子文件 (.torrent) 解析',
    ic: 'BT',
    cat: 'crypto',
    desc: '本地解析 Bencode 种子结构，提取文件名、体积、Tracker、InfoHash 与磁力链。',
    keywords: 'torrent bt 种子 bencode magnet 磁力链 infohash'
  },
  {
    id: 'magicbytes',
    name: 'MagicBytes 文件头识别',
    ic: 'MB',
    cat: 'crypto',
    desc: '读取任意文件前 32 字节十六进制签名，识别真实文件类型与魔数速查表。',
    keywords: 'magicbytes 魔数 文件头 二进制 文件签名 真实格式'
  },

  // ---- 3. 文本与 PDF (9) ----
  {
    id: 'markdown',
    name: 'Markdown 实时编辑器',
    ic: 'MD',
    cat: 'text',
    desc: '分栏实时渲染 Markdown 预览，支持复制 HTML 与导出 .md / .html 文件。',
    keywords: 'markdown md 编辑器 预览 html 写作'
  },
  {
    id: 'wordcount',
    name: '字数统计 & 文本整理',
    ic: 'WC',
    cat: 'text',
    desc: '统计汉字/英文词/字节/段落与阅读时长，支持去重、排序、去空行与大小写。',
    keywords: '字数统计 字符数 去重 排序 文本处理 wordcount'
  },
  {
    id: 'subtitle',
    name: '字幕格式转换 (SRT/VTT/LRC)',
    ic: 'SR',
    cat: 'text',
    desc: 'SRT、WebVTT、LRC 歌词字幕互转，并支持时间轴整体提前/延后微调。',
    keywords: 'srt vtt lrc 字幕 转换 时间轴 偏移'
  },
  {
    id: 'teleprompter',
    name: '在线提词器',
    ic: 'TP',
    cat: 'text',
    desc: '录制/演讲平滑自动滚屏提词器，支持速度、字号、镜面翻转与空格启停。',
    keywords: '提词器 teleprompter 演讲 口播 滚动'
  },
  {
    id: 'danmu',
    name: '手持弹幕',
    ic: 'DM',
    cat: 'text',
    desc: '接机/演唱会全屏大字横向滚动手持弹幕，自定义配色、字号与滚速。',
    keywords: '弹幕 手持弹幕 led 滚屏 应援'
  },
  {
    id: 'gridpaper',
    name: '字帖 & 格子纸生成器',
    ic: 'GP',
    cat: 'text',
    desc: '田字格/米字格描红字帖，以及方格纸、点阵纸、康奈尔笔记、五线谱可打印模板。',
    keywords: '字帖 田字格 米字格 格子纸 点阵纸 五线谱 打印'
  },
  {
    id: 'ascii-art',
    name: 'ASCII 字符画生成',
    ic: 'AA',
    cat: 'text',
    desc: '将输入文字或上传图片转换为等宽 ASCII 字符画，支持反转与密度调节。',
    keywords: 'ascii art 字符画 图片转字符 艺术字'
  },
  {
    id: 'renamer',
    name: '文件批量重命名脚本生成',
    ic: 'RN',
    cat: 'text',
    desc: '选择本地文件实时预览前后缀、正则替换与序号命名，生成 PowerShell / Bash 脚本。',
    keywords: '重命名 批量 rename 脚本 powershell bash'
  },
  {
    id: 'pdf-tools',
    name: '本地 PDF 工具箱 (合/拆/图转/页码)',
    ic: 'PD',
    cat: 'text',
    desc: '纯本地离线 PDF 合并、按页分割、多图转 PDF、添加页码与页面旋转，文件不离机。',
    keywords: 'pdf 合并 分割 拆分 图片转pdf 页码 旋转 调整'
  },

  // ---- 4. 图像与设计 (9) ----
  {
    id: 'color',
    name: '颜色转换 & WCAG 对比度',
    ic: 'CL',
    cat: 'image',
    desc: 'HEX / RGB / HSL / CMYK 互转、前景背景 WCAG AA/AAA 对比度与色阶预览。',
    keywords: 'color 颜色 hex rgb hsl cmyk 配色 对比度 wcag'
  },
  {
    id: 'qrcode',
    name: '二维码 & 条形码生成',
    ic: 'QR',
    cat: 'image',
    desc: '生成可自定义容错率与配色的 PNG/SVG 二维码，以及标准 Code128 条形码。',
    keywords: 'qrcode 二维码 barcode 条形码 code128 png svg'
  },
  {
    id: 'img-convert',
    name: '图片压缩 & 格式转换',
    ic: 'IC',
    cat: 'image',
    desc: '纯浏览器压缩体积、缩放分辨率并转换为 WebP / JPEG / PNG，实时对比压缩率。',
    keywords: '图片压缩 格式转换 webp jpeg png 缩放 tinyimage'
  },
  {
    id: 'img-base64',
    name: '图片 Base64 & 信息查看',
    ic: 'B6',
    cat: 'image',
    desc: '图片与 DataURL Base64 互转，查看尺寸、宽高比、体积并提取主色板。',
    keywords: 'base64 dataurl 图片信息 尺寸 色板 imageinspector'
  },
  {
    id: 'watermark',
    name: '图片平铺加水印',
    ic: 'WM',
    cat: 'image',
    desc: '本地为证件或作品添加斜向平铺防盗文字水印，调节角度、透明度与间距。',
    keywords: '水印 watermark 证件防盗 图片水印'
  },
  {
    id: 'img-studio',
    name: '拼图 / 九宫格切图 / 证件照排版',
    ic: 'PS',
    cat: 'image',
    desc: '多图长图/网格拼接、自定义行列切图（九宫格）、一寸/二寸证件照裁剪与 6 寸排版。',
    keywords: '拼图 切图 九宫格 证件照 排版 collage stitch'
  },
  {
    id: 'icon-gen',
    name: 'Favicon / AppIcon / 占位图 / Email图',
    ic: 'FA',
    cat: 'image',
    desc: '一键导出多尺寸 Favicon 与 App Icon、生成纯色占位图与防爬虫邮箱图片。',
    keywords: 'favicon appicon 占位图 placeholder email图片 图标'
  },
  {
    id: 'signature',
    name: '电子签名图片生成',
    ic: 'SG',
    cat: 'image',
    desc: '流畅 Canvas 手写电子签名，支持笔色、粗细、撤销与透明背景 PNG 下载。',
    keywords: '签名 电子签名 手写 signature png'
  },
  {
    id: 'whiteboard',
    name: '在线白板画板',
    ic: 'WB',
    cat: 'image',
    desc: '支持自由画笔、直线、矩形、圆形、橡皮擦、撤销与导出 PNG 图片。',
    keywords: '白板 画板 涂鸦 whiteboard canvas 绘图'
  },

  // ---- 5. 数学与计算 (8) ----
  {
    id: 'calc',
    name: '科学计算器 & 分数计算器',
    ic: 'CA',
    cat: 'calc',
    desc: '支持三角/对数/幂/括号的表达式计算器，以及真假分数精确约分四则运算。',
    keywords: '计算器 科学计算 分数约分 fraction calc'
  },
  {
    id: 'datecalc',
    name: '日期时间计算器',
    ic: 'DT',
    cat: 'calc',
    desc: '计算两个日期间隔天数/工作日、按天数推算目标日期，显示星期与周数。',
    keywords: '日期 计算器 天数差 工作日 datecalc 推算'
  },
  {
    id: 'tax',
    name: '个人所得税计算器',
    ic: 'TX',
    cat: 'calc',
    desc: '按中国综合所得 7 级累进税率计算五险一金、专项附加扣除与税后到手收入。',
    keywords: '个税 个人所得税 工资 税后 计算器 tax'
  },
  {
    id: 'loan',
    name: '房贷 / 贷款计算器',
    ic: 'LN',
    cat: 'calc',
    desc: '等额本息与等额本金对比，展示月供、总利息及逐期本息还款计划表。',
    keywords: '房贷 贷款 等额本息 等额本金 月供 利息 loan'
  },
  {
    id: 'coordinate',
    name: '地图坐标系转换',
    ic: 'MP',
    cat: 'calc',
    desc: 'WGS84（GPS）、GCJ02（高德/腾讯）与 BD09（百度）经纬度高精度互转及测距。',
    keywords: '地图 坐标系 经纬度 wgs84 gcj02 bd09 高德 百度 gps'
  },
  {
    id: 'unit',
    name: '全能单位转换器',
    ic: 'UN',
    cat: 'calc',
    desc: '长度、重量、面积、体积、温度、速度、存储容量（B~TB）与时间实时换算。',
    keywords: '单位 换算 长度 重量 温度 存储 字节 unit'
  },
  {
    id: 'daxie',
    name: '人民币大写 & 硬盘整数分区',
    ic: 'DX',
    cat: 'calc',
    desc: '数字金额一键转财务中文大写（壹贰叁…整），附 Windows NTFS/FAT32 整数分区计算。',
    keywords: '大写 人民币 财务 硬盘分区 整数分区 ntfs partition'
  },
  {
    id: 'boxsize',
    name: '纸箱尺寸与材积重计算',
    ic: 'BX',
    cat: 'calc',
    desc: '根据长宽高计算纸箱体积、展开面积与国际/国内快递抛重（÷5000 / ÷6000）。',
    keywords: '纸箱 体积 材积重 抛重 快递 物流 boxsize'
  },

  // ---- 6. 音乐与生活 (5) ----
  {
    id: 'metronome',
    name: '专业节拍器',
    ic: 'MT',
    cat: 'life',
    desc: 'Web Audio 精准节拍器，支持 30–240 BPM、多种拍号、强弱拍指示与 Tap 测速。',
    keywords: '节拍器 metronome bpm 节奏 拍号 tap 音乐'
  },
  {
    id: 'tuner',
    name: '吉他调音器',
    ic: 'GT',
    cat: 'life',
    desc: '标准六弦（E2-A2-D3-G3-B3-E4）基准发声 + 麦克风实时音高偏移检测。',
    keywords: '吉他 调音器 tuner 音高 弦乐 标准音'
  },
  {
    id: 'timer',
    name: '多通道计时器 & 番茄钟',
    ic: 'TM',
    cat: 'life',
    desc: '同时运行多组命名倒计时与秒表，内置 25 分钟番茄钟，到时本地提示音。',
    keywords: '计时器 倒计时 秒表 番茄钟 timer pomodoro'
  },
  {
    id: 'random-fun',
    name: '抛硬币 & 今天吃什么',
    ic: 'RN',
    cat: 'life',
    desc: '动效抛硬币（带正反次数统计）与可自定义菜单的随机抽签「今天吃什么」。',
    keywords: '抛硬币 今天吃什么 抽签 随机 决策 coin eat'
  },
  {
    id: 'relationship',
    name: '亲戚称谓计算器',
    ic: 'RL',
    cat: 'life',
    desc: '逐级点击亲属关系链，快速推算中国传统直系/旁系亲戚准确称呼。',
    keywords: '亲戚 称谓 称呼 关系 计算器 过年 relationship'
  },

  // ---- 7. 速查百科表 (7) ----
  {
    id: 'periodic',
    name: '化学元素周期表',
    ic: 'EL',
    cat: 'ref',
    desc: '完整 118 种化学元素交互表，支持按名称/符号检索并查看原子序数与相对原子质量。',
    keywords: '元素周期表 化学 原子序数 原子量 periodic'
  },
  {
    id: 'linux',
    name: 'Linux 常用命令速查',
    ic: 'SH',
    cat: 'ref',
    desc: '精选高频文件、进程、网络、压缩、权限与 systemd 运维命令，点击一键复制。',
    keywords: 'linux shell 命令 运维 chmod tar grep ss systemctl'
  },
  {
    id: 'symbols',
    name: 'HTML 实体 & 键盘符号读法',
    ic: 'SY',
    cat: 'ref',
    desc: 'HTML 特殊字符编码表一键复制，以及编程键盘符号标准英文名称与读法对照。',
    keywords: 'html 实体 特殊字符 符号 键盘 英文读法 entity symbol'
  },
  {
    id: 'specs',
    name: '纸张 / 图片规格 / 服装尺码表',
    ic: 'SP',
    cat: 'ref',
    desc: 'A/B 系列纸张尺寸（mm & 300DPI 像素）、常用图片/证件照规格与中外服装鞋码对照。',
    keywords: '纸张尺寸 a4 图片规格 尺码 鞋码 对照表 papersize'
  },
  {
    id: 'atlas',
    name: '中国朝代 / 各国首都 / 顶级域名',
    ic: 'AT',
    cat: 'ref',
    desc: '中国历史朝代纪年表、全球主要国家首都检索以及常见 TLD 顶级域名含义。',
    keywords: '朝代 历史 首都 国家 顶级域名 tld dynasty capital'
  },
  {
    id: 'blood-zodiac',
    name: '血型遗传规律 & 生肖干支',
    ic: 'BZ',
    cat: 'ref',
    desc: '根据父母 ABO 血型推算子女可能血型；输入年份查询生肖、天干地支与五行。',
    keywords: '血型 遗传 abo 生肖 干支 年份 blood zodiac'
  },
  {
    id: 'font-pronounce',
    name: '字体栈预览 & 程序员词汇发音',
    ic: 'FN',
    cat: 'ref',
    desc: '实时对比中英文字体渲染效果，并用浏览器语音朗读常见易读错的计算机英文词汇。',
    keywords: '字体 font 程序员 发音 读音 nginx linux cache pronounce'
  }
];

export function findLocalTool(id: string | undefined): LocalToolDef {
  return LOCAL_TOOLS.find((t) => t.id === id) ?? LOCAL_TOOLS[0];
}
