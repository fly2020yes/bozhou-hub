import { useMemo, useState } from 'react';
import { copyText } from '../helpers';

/* ============================================================
   1. 化学元素周期表 — 完整 118 元素 (periodic)
   ============================================================ */
const ELEMENTS_RAW =
  '1|H|氢|1.008;2|He|氦|4.003;3|Li|锂|6.94;4|Be|铍|9.012;5|B|硼|10.81;6|C|碳|12.011;7|N|氮|14.007;8|O|氧|15.999;9|F|氟|18.998;10|Ne|氖|20.180;' +
  '11|Na|钠|22.990;12|Mg|镁|24.305;13|Al|铝|26.982;14|Si|硅|28.085;15|P|磷|30.974;16|S|硫|32.06;17|Cl|氯|35.45;18|Ar|氩|39.948;19|K|钾|39.098;20|Ca|钙|40.078;' +
  '21|Sc|钪|44.956;22|Ti|钛|47.867;23|V|钒|50.942;24|Cr|铬|51.996;25|Mn|锰|54.938;26|Fe|铁|55.845;27|Co|钴|58.933;28|Ni|镍|58.693;29|Cu|铜|63.546;30|Zn|锌|65.38;' +
  '31|Ga|镓|69.723;32|Ge|锗|72.63;33|As|砷|74.922;34|Se|硒|78.971;35|Br|溴|79.904;36|Kr|氪|83.798;37|Rb|铷|85.468;38|Sr|锶|87.62;39|Y|钇|88.906;40|Zr|锆|91.224;' +
  '41|Nb|铌|92.906;42|Mo|钼|95.95;43|Tc|锝|98;44|Ru|钌|101.07;45|Rh|铑|102.91;46|Pd|钯|106.42;47|Ag|银|107.87;48|Cd|镉|112.41;49|In|铟|114.82;50|Sn|锡|118.71;' +
  '51|Sb|锑|121.76;52|Te|碲|127.60;53|I|碘|126.90;54|Xe|氙|131.29;55|Cs|铯|132.91;56|Ba|钡|137.33;57|La|镧|138.91;58|Ce|铈|140.12;59|Pr|镨|140.91;60|Nd|钕|144.24;' +
  '61|Pm|钷|145;62|Sm|钐|150.36;63|Eu|铕|151.96;64|Gd|钆|157.25;65|Tb|铽|158.93;66|Dy|镝|162.50;67|Ho|钬|164.93;68|Er|铒|167.26;69|Tm|铥|168.93;70|Yb|镱|173.05;' +
  '71|Lu|镥|174.97;72|Hf|铪|178.49;73|Ta|钽|180.95;74|W|钨|183.84;75|Re|铼|186.21;76|Os|锇|190.23;77|Ir|铱|192.22;78|Pt|铂|195.08;79|Au|金|196.97;80|Hg|汞|200.59;' +
  '81|Tl|铊|204.38;82|Pb|铅|207.2;83|Bi|铋|208.98;84|Po|钋|209;85|At|砹|210;86|Rn|氡|222;87|Fr|钫|223;88|Ra|镭|226;89|Ac|锕|227;90|Th|钍|232.04;' +
  '91|Pa|镤|231.04;92|U|铀|238.03;93|Np|镎|237;94|Pu|钚|244;95|Am|镅|243;96|Cm|锔|247;97|Bk|锫|247;98|Cf|锎|251;99|Es|锿|252;100|Fm|镄|257;' +
  '101|Md|钔|258;102|No|锘|259;103|Lr|铹|266;104|Rf|𬬻|267;105|Db|𬭊|268;106|Sg|𬭳|269;107|Bh|𬭛|270;108|Hs|𬭶|277;109|Mt|鿏|278;110|Ds|𫟼|281;' +
  '111|Rg|𬬭|282;112|Cn|鿔|285;113|Nh|鿭|286;114|Fl|𫓧|289;115|Mc|镆|290;116|Lv|𫟷|293;117|Ts|鿬|294;118|Og|气|294';

const ELEMENTS = ELEMENTS_RAW.split(';').map((row) => {
  const [n, sym, zh, mass] = row.split('|');
  return { n: Number(n), sym, zh, mass };
});

function PeriodicTool() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(ELEMENTS[5]); // Carbon
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return ELEMENTS;
    return ELEMENTS.filter((e) => e.sym.toLowerCase().includes(k) || e.zh.includes(k) || String(e.n) === k);
  }, [q]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input className="bz-input" style={{ maxWidth: 260 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索原子序数 / 符号 / 中文名 (如 Fe / 铁 / 26)" />
        <span className="bz-tag bz-tag--jade">
          当前：{sel.n} 号 · {sel.sym} ({sel.zh}) · 相对原子质量 {sel.mass}
        </span>
      </div>
      <div className="tb-el-grid">
        {list.map((e) => (
          <button key={e.n} className={`tb-el-cell ${sel.n === e.n ? 'on' : ''}`} onClick={() => setSel(e)}>
            <small className="bz-mono">{e.n}</small>
            <strong>{e.sym}</strong>
            <span>{e.zh}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   2. Linux 常用命令速查 (linux)
   ============================================================ */
const LINUX_CMDS = [
  { cat: '文件', cmd: 'ls -lah', desc: '按人类可读体积列出全部文件（含隐藏）' },
  { cat: '文件', cmd: 'find . -name "*.log" -mtime +7 -delete', desc: '查找并删除 7 天前的 .log 日志' },
  { cat: '文件', cmd: 'du -sh * | sort -hr | head -n 20', desc: '按体积倒序查看当前目录占用最大的 20 项' },
  { cat: '文本', cmd: 'grep -rnE "ERROR|FATAL" /var/log/nginx/', desc: '递归正则检索日志中的错误行' },
  { cat: '文本', cmd: 'tail -f -n 200 app.log', desc: '实时追踪日志末尾 200 行输出' },
  { cat: '压缩', cmd: 'tar -czvf archive.tar.gz ./dir', desc: 'gzip 打包压缩目录' },
  { cat: '压缩', cmd: 'tar -xzvf archive.tar.gz -C /target', desc: '解压 tar.gz 到指定目录' },
  { cat: '网络', cmd: 'ss -tulpn', desc: '查看所有监听中的 TCP/UDP 端口及对应进程' },
  { cat: '网络', cmd: 'curl -I -L https://example.com', desc: '仅查看响应头并跟随重定向' },
  { cat: '网络', cmd: 'rsync -avz --progress src/ user@host:/dst/', desc: '增量同步目录并显示传输进度' },
  { cat: '进程', cmd: 'ps aux --sort=-%mem | head -n 15', desc: '按内存占用从高到低查看前 15 个进程' },
  { cat: '权限', cmd: 'chmod -R a+rX /var/www/site', desc: '为静态站点安全授予只读与目录进入权限' },
  { cat: '服务', cmd: 'systemctl status nginx && nginx -t', desc: '检查 Nginx 运行状态与配置语法' },
  { cat: '服务', cmd: 'journalctl -u nginx -n 100 --no-pager', desc: '查看 systemd 服务最近 100 条日志' },
  { cat: '系统', cmd: 'df -h && free -h && uptime', desc: '一览磁盘剩余、内存与系统负载' },
  { cat: 'SSH', cmd: 'ssh -i ~/.ssh/key.pem root@host', desc: '使用指定私钥登录远程主机' }
];

function LinuxTool() {
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState('');
  const list = LINUX_CMDS.filter((c) => (c.cat + c.cmd + c.desc).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="tb-stack">
      <input className="bz-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="按关键词过滤：nginx / tar / ss / 内存 / 权限…" />
      <div className="tb-list">
        {list.map((item) => (
          <div key={item.cmd} className="tb-kv">
            <span className="bz-tag" style={{ minWidth: 50, justifyContent: 'center' }}>{item.cat}</span>
            <code className="bz-mono" style={{ color: 'var(--bz-jade)', flex: 1 }}>{item.cmd}</code>
            <span className="tb-muted" style={{ fontSize: 12 }}>{item.desc}</span>
            <button
              className="bz-btn bz-btn--sm"
              onClick={() => { copyText(item.cmd); setCopied(item.cmd); setTimeout(() => setCopied(''), 1200); }}
            >
              {copied === item.cmd ? '已复制' : '复制'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   3. HTML 实体 & 键盘符号读法 (symbols)
   ============================================================ */
const HTML_ENTITIES = [
  ['&nbsp;', '空格'], ['&lt;', '<'], ['&gt;', '>'], ['&amp;', '&'], ['&quot;', '"'], ['&apos;', "'"],
  ['&copy;', '©'], ['&reg;', '®'], ['&trade;', '™'], ['&yen;', '¥'], ['&euro;', '€'], ['&times;', '×'],
  ['&divide;', '÷'], ['&plusmn;', '±'], ['&ne;', '≠'], ['&le;', '≤'], ['&ge;', '≥'], ['&infin;', '∞'],
  ['&larr;', '←'], ['&rarr;', '→'], ['&uarr;', '↑'], ['&darr;', '↓'], ['&middot;', '·'], ['&hellip;', '…']
];

const KEY_SYMBOLS = [
  ['~', 'tilde', '波浪号'], ['`', 'backtick / grave', '反引号'], ['!', 'exclamation / bang', '感叹号'],
  ['@', 'at sign', '艾特符'], ['#', 'hash / pound / sharp', '井号'], ['$', 'dollar sign', '美元符'],
  ['%', 'percent', '百分号'], ['^', 'caret / circumflex', '脱字符'], ['&', 'ampersand', '和号'],
  ['*', 'asterisk / star', '星号'], ['_', 'underscore', '下划线'], ['-', 'hyphen / dash', '连字符'],
  ['|', 'pipe / vertical bar', '管道符'], ['\\', 'backslash', '反斜杠'], ['/', 'slash', '正斜杠'],
  [':', 'colon', '冒号'], [';', 'semicolon', '分号'], ['<>', 'angle brackets', '尖括号'],
  ['[]', 'square brackets', '方括号'], ['{}', 'curly braces', '花括号'], ['()', 'parentheses', '圆括号']
];

function SymbolsTool() {
  return (
    <div className="tb-grid-2">
      <div className="tb-box">
        <div className="tb-box-hd"><span>HTML 实体速查（点击复制）</span></div>
        <div className="tb-row tb-wrap">
          {HTML_ENTITIES.map(([code, ch]) => (
            <button key={code} className="bz-btn bz-btn--sm" onClick={() => copyText(code)}>
              <strong>{ch}</strong> <span className="bz-mono tb-muted">{code}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>键盘编程符号中英文标准读法</span></div>
        <div className="tb-list" style={{ maxHeight: 340, overflow: 'auto' }}>
          {KEY_SYMBOLS.map(([sym, en, zh]) => (
            <div key={sym} className="tb-kv">
              <strong className="bz-mono" style={{ width: 32, color: 'var(--bz-lamp-hi)' }}>{sym}</strong>
              <span className="bz-mono" style={{ flex: 1 }}>{en}</span>
              <span className="tb-muted">{zh}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   4. 纸张 / 图片规格 / 服装鞋码对照表 (specs)
   ============================================================ */
function SpecsTool() {
  const [tab, setTab] = useState<'paper' | 'photo' | 'size'>('paper');

  return (
    <div className="tb-stack">
      <div className="tb-row">
        <button className={`bz-btn bz-btn--sm ${tab === 'paper' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('paper')}>ISO 纸张尺寸</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'photo' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('photo')}>常见图片 / 证件照规格</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'size' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('size')}>鞋码 &amp; 服装尺码</button>
      </div>

      {tab === 'paper' && (
        <div className="tb-box">
          <div className="tb-list bz-mono">
            {[
              ['A0', '841 × 1189 mm', '9933 × 14043 px (300DPI)'],
              ['A1', '594 × 841 mm', '7016 × 9933 px'],
              ['A2', '420 × 594 mm', '4961 × 7016 px'],
              ['A3', '297 × 420 mm', '3508 × 4961 px'],
              ['A4', '210 × 297 mm', '2480 × 3508 px'],
              ['A5', '148 × 210 mm', '1748 × 2480 px'],
              ['B5', '176 × 250 mm', '2079 × 2953 px'],
              ['Letter', '215.9 × 279.4 mm', '2550 × 3300 px']
            ].map(([name, mm, px]) => (
              <div key={name} className="tb-kv"><strong style={{ width: 80 }}>{name}</strong><span style={{ flex: 1 }}>{mm}</span><span className="tb-muted">{px}</span></div>
            ))}
          </div>
        </div>
      )}

      {tab === 'photo' && (
        <div className="tb-box">
          <div className="tb-list bz-mono">
            {[
              ['一寸证件照', '25 × 35 mm', '295 × 413 px (300DPI)'],
              ['小二寸', '35 × 45 mm', '413 × 531 px'],
              ['二寸证件照', '35 × 49 mm', '413 × 579 px'],
              ['6 寸冲印 (4R)', '102 × 152 mm', '1200 × 1800 px'],
              ['公众号封面大图', '2.35 : 1', '900 × 383 px'],
              ['B 站 / YouTube 封面', '16 : 9', '1280 × 720 / 1920 × 1080 px'],
              ['小红书竖图', '3 : 4', '1242 × 1660 px']
            ].map(([name, mm, px]) => (
              <div key={name} className="tb-kv"><strong style={{ width: 150 }}>{name}</strong><span style={{ flex: 1 }}>{mm}</span><span className="tb-muted">{px}</span></div>
            ))}
          </div>
        </div>
      )}

      {tab === 'size' && (
        <div className="tb-box">
          <div className="tb-list bz-mono">
            {[
              ['EU 37', '脚长 235 mm', 'US 5.5 / UK 4.5'],
              ['EU 38', '脚长 240 mm', 'US 6 / UK 5'],
              ['EU 39', '脚长 245 mm', 'US 6.5 / UK 5.5'],
              ['EU 40', '脚长 250 mm', 'US 7 / UK 6'],
              ['EU 41', '脚长 255 mm', 'US 8 / UK 7'],
              ['EU 42', '脚长 260 mm', 'US 8.5 / UK 7.5'],
              ['EU 43', '脚长 265 mm', 'US 9.5 / UK 8.5'],
              ['EU 44', '脚长 270 mm', 'US 10 / UK 9'],
              ['上装 S / M / L / XL', '胸围 88 / 92 / 96 / 100 cm', '身高 165 / 170 / 175 / 180']
            ].map(([a, b, c]) => (
              <div key={a} className="tb-kv"><strong style={{ width: 140 }}>{a}</strong><span style={{ flex: 1 }}>{b}</span><span className="tb-muted">{c}</span></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   5. 中国朝代 / 各国首都 / 顶级域名 (atlas)
   ============================================================ */
const DYNASTIES = [
  ['夏朝', '约前2070—前1600', '大禹'], ['商朝', '约前1600—前1046', '商汤'], ['周朝（西周/东周）', '前1046—前256', '周武王'],
  ['秦朝', '前221—前207', '秦始皇嬴政'], ['汉朝（西汉/东汉）', '前202—220', '汉高祖刘邦 / 光武帝刘秀'],
  ['三国', '220—280', '魏/蜀/吴'], ['晋朝（西晋/东晋）', '266—420', '司马炎'], ['南北朝', '420—589', '南宋齐梁陈 / 北魏齐周'],
  ['隋朝', '581—618', '隋文帝杨坚'], ['唐朝', '618—907', '唐高祖李渊'], ['五代十国', '907—960', '后梁唐晋汉周'],
  ['宋朝（北宋/南宋）', '960—1279', '宋太祖赵匡胤'], ['元朝', '1271—1368', '元世祖忽必烈'],
  ['明朝', '1368—1644', '明太祖朱元璋'], ['清朝', '1636—1912', '清太祖努尔哈赤 / 顺治入关']
];

const CAPITALS = [
  ['中国', '北京', '亚洲'], ['日本', '东京', '亚洲'], ['韩国', '首尔', '亚洲'], ['新加坡', '新加坡', '亚洲'], ['印度', '新德里', '亚洲'],
  ['美国', '华盛顿特区', '北美洲'], ['加拿大', '渥太华', '北美洲'], ['英国', '伦敦', '欧洲'], ['法国', '巴黎', '欧洲'], ['德国', '柏林', '欧洲'],
  ['意大利', '罗马', '欧洲'], ['瑞士', '伯尔尼', '欧洲'], ['澳大利亚', '堪培拉', '大洋洲'], ['巴西', '巴西利亚', '南美洲'], ['埃及', '开罗', '非洲']
];

const TLDS = [
  ['.com', '商业机构（最通用）'], ['.org', '非营利组织'], ['.net', '网络服务机构'], ['.dev', '开发者与软件项目（强制 HTTPS）'],
  ['.io', '科技/创业项目常用（原英属印度洋领地）'], ['.ai', '人工智能项目常用（原安圭拉）'], ['.app', '应用软件（强制 HTTPS）'],
  ['.cn', '中国国家顶级域名'], ['.edu', '教育机构'], ['.gov', '政府部门'], ['.me', '个人主页/工作室'], ['.top / .xyz', '通用新顶级域']
];

function AtlasTool() {
  const [tab, setTab] = useState<'dynasty' | 'capital' | 'tld'>('dynasty');
  const [q, setQ] = useState('');

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className={`bz-btn bz-btn--sm ${tab === 'dynasty' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('dynasty')}>中国历史朝代</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'capital' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('capital')}>世界各国首都</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'tld' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('tld')}>顶级域名 TLD</button>
        <input className="bz-input" style={{ maxWidth: 220 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="快速筛选…" />
      </div>

      <div className="tb-box">
        <div className="tb-list">
          {tab === 'dynasty' && DYNASTIES.filter((r) => r.join('').includes(q)).map(([name, era, founder]) => (
            <div key={name} className="tb-kv"><strong style={{ width: 150 }}>{name}</strong><span className="bz-mono" style={{ flex: 1 }}>{era}</span><span className="tb-muted">{founder}</span></div>
          ))}
          {tab === 'capital' && CAPITALS.filter((r) => r.join('').includes(q)).map(([c, cap, reg]) => (
            <div key={c} className="tb-kv"><strong style={{ width: 120 }}>{c}</strong><span style={{ flex: 1 }}>{cap}</span><span className="tb-muted">{reg}</span></div>
          ))}
          {tab === 'tld' && TLDS.filter((r) => r.join('').toLowerCase().includes(q.toLowerCase())).map(([tld, desc]) => (
            <div key={tld} className="tb-kv"><strong className="bz-mono" style={{ width: 110, color: 'var(--bz-jade)' }}>{tld}</strong><span>{desc}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   6. 血型遗传规律 & 生肖天干地支 (blood-zodiac)
   ============================================================ */
const BLOOD_TABLE: Record<string, { possible: string; impossible: string }> = {
  'A+A': { possible: 'A、O', impossible: 'B、AB' },
  'A+B': { possible: 'A、B、AB、O', impossible: '无' },
  'A+O': { possible: 'A、O', impossible: 'B、AB' },
  'A+AB': { possible: 'A、B、AB', impossible: 'O' },
  'B+B': { possible: 'B、O', impossible: 'A、AB' },
  'B+O': { possible: 'B、O', impossible: 'A、AB' },
  'B+AB': { possible: 'A、B、AB', impossible: 'O' },
  'O+O': { possible: 'O', impossible: 'A、B、AB' },
  'O+AB': { possible: 'A、B', impossible: 'O、AB' },
  'AB+AB': { possible: 'A、B、AB', impossible: 'O' }
};

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZODIACS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

function BloodZodiacTool() {
  const [p1, setP1] = useState('A');
  const [p2, setP2] = useState('B');
  const [year, setYear] = useState(2026);

  const key = BLOOD_TABLE[`${p1}+${p2}`] ? `${p1}+${p2}` : `${p2}+${p1}`;
  const blood = BLOOD_TABLE[key];

  const stemIdx = ((year - 4) % 10 + 10) % 10;
  const branchIdx = ((year - 4) % 12 + 12) % 12;

  return (
    <div className="tb-grid-2">
      <div className="tb-box">
        <div className="tb-box-hd"><span>ABO 血型遗传推算</span></div>
        <div className="tb-row">
          <select className="bz-input" value={p1} onChange={(e) => setP1(e.target.value)}>{['A', 'B', 'O', 'AB'].map((x) => <option key={x}>{x}</option>)}</select>
          <span>×</span>
          <select className="bz-input" value={p2} onChange={(e) => setP2(e.target.value)}>{['A', 'B', 'O', 'AB'].map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <div className="tb-list" style={{ marginTop: 12 }}>
          <div className="tb-kv"><span className="tb-muted">子女可能血型</span><strong style={{ color: 'var(--bz-jade)' }}>{blood.possible}</strong></div>
          <div className="tb-kv"><span className="tb-muted">一般不可能</span><span>{blood.impossible}</span></div>
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>年份 → 生肖 &amp; 天干地支</span></div>
        <input type="number" className="bz-input bz-mono" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        <div style={{ marginTop: 14, fontSize: 22 }}>
          {year} 年 · <strong style={{ color: 'var(--bz-lamp-hi)' }}>{STEMS[stemIdx]}{BRANCHES[branchIdx]}年</strong> · 生肖 <strong>{ZODIACS[branchIdx]}</strong>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   7. 字体渲染预览 & 程序员易读错词发音 (font-pronounce)
   ============================================================ */
const TECH_WORDS = [
  ['Nginx', 'Engine-X', '/ˈendʒɪn eks/'],
  ['Linux', 'LIH-nuks', '/ˈlɪnəks/'],
  ['Cache', 'kash', '/kæʃ/'],
  ['Daemon', 'DEE-mun', '/ˈdiːmən/'],
  ['GUI', 'goo-ee', '/ˈɡuːi/'],
  ['SQL', 'sequel / S-Q-L', '/ˈsiːkwəl/'],
  ['Vue', 'view', '/vjuː/'],
  ['Vite', 'veet', '/viːt/'],
  ['JSON', 'JAY-sən', '/ˈdʒeɪsən/'],
  ['AJAX', 'AY-jaks', '/ˈeɪdʒæks/'],
  ['Deque', 'deck', '/dek/'],
  ['Tuple', 'tuh-pul / too-pul', '/ˈtjuːpəl/'],
  ['Sudo', 'SOO-doo', '/ˈsuːduː/'],
  ['Kubernetes', 'koo-ber-NET-eez', '/ˌkuːbərˈnɛtiːz/'],
  ['Archive', 'AR-kyve', '/ˈɑːrkaɪv/'],
  ['Null', 'nuhl', '/nʌl/']
];

const FONT_STACKS = [
  ['系统无衬线', '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'],
  ['中文衬线体', '"Songti SC", "STSong", "SimSun", Georgia, serif'],
  ['楷体风格', '"KaiTi", "STKaiti", "BiauKai", serif'],
  ['代码等宽体', '"JetBrains Mono", "Fira Code", Consolas, ui-monospace, monospace']
];

function FontPronounceTool() {
  const [sample, setSample] = useState('以码为舟 · 以心为灯 — The quick brown fox jumps over 0123456789.');
  const [size, setSize] = useState(20);

  const speak = (word: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word === 'Nginx' ? 'Engine X' : word === 'Vite' ? 'veet' : word);
    u.lang = 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>本地字体栈实时对比</span></div>
        <div className="tb-row tb-wrap" style={{ marginBottom: 10 }}>
          <input className="bz-input" style={{ flex: 1, minWidth: 220 }} value={sample} onChange={(e) => setSample(e.target.value)} />
          <label className="tb-chk">字号 <input type="range" min={14} max={36} value={size} onChange={(e) => setSize(Number(e.target.value))} /> {size}px</label>
        </div>
        <div className="tb-list">
          {FONT_STACKS.map(([name, stack]) => (
            <div key={name} className="tb-kv" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
              <small className="tb-muted">{name}</small>
              <div style={{ fontFamily: stack, fontSize: size }}>{sample}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>程序员高频易读错词汇（点击语音朗读）</span></div>
        <div className="tb-row tb-wrap">
          {TECH_WORDS.map(([w, hint, ipa]) => (
            <button key={w} className="bz-btn bz-btn--sm" onClick={() => speak(w)}>
              <strong>🔊 {w}</strong>
              <span className="bz-mono tb-muted">{ipa}</span>
              <span className="tb-muted">({hint})</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReferenceToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'periodic': return <PeriodicTool />;
    case 'linux': return <LinuxTool />;
    case 'symbols': return <SymbolsTool />;
    case 'specs': return <SpecsTool />;
    case 'atlas': return <AtlasTool />;
    case 'blood-zodiac': return <BloodZodiacTool />;
    case 'font-pronounce': return <FontPronounceTool />;
    default: return <PeriodicTool />;
  }
}
