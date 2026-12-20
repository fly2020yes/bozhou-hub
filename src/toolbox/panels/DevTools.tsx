import { useEffect, useMemo, useRef, useState } from 'react';
import * as yaml from 'js-yaml';
import { copyText, downloadText, escapeHtml } from '../helpers';

/* ============================================================
   1. 正则测试工具 (regex)
   ============================================================ */
const REGEX_PRESETS: Array<{ label: string; pattern: string; flags: string; sample: string }> = [
  {
    label: '电子邮箱',
    pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.-]+',
    flags: 'g',
    sample: '联系泊舟 studio@bozhou.dev 或 ops+alert@sub.example.cn 反馈建议。'
  },
  {
    label: '中国手机号',
    pattern: '1[3-9]\\d{9}',
    flags: 'g',
    sample: '值班热线：13800138000 / 备用号 18612345678（非号码 12345678901）。'
  },
  {
    label: 'URL 链接',
    pattern: 'https?://[\\w\\-._~:/?#[\\]@!$&\'()*+,;=%]+',
    flags: 'g',
    sample: '官网 https://bozhou.dev/tools?tab=dev 和文档 http://docs.example.com:8080/v1'
  },
  {
    label: 'IPv4 地址',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b',
    flags: 'g',
    sample: '网关 192.168.1.1，服务器 203.0.113.10，无效 999.1.2.3'
  },
  {
    label: '中文字符',
    pattern: '[\\u4e00-\\u9fa5]+',
    flags: 'g',
    sample: 'Bozhou Hub 泊舟软件开发工作室 2026 以码为舟'
  }
];

function RegexTool() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState(REGEX_PRESETS[0].sample);
  const [replaceWith, setReplaceWith] = useState('[$&]');

  const result = useMemo(() => {
    if (!pattern) return { error: '', matches: [] as RegExpExecArray[], replaced: text, highlighted: escapeHtml(text) };
    try {
      const safeFlags = flags.includes('g') ? flags : flags + 'g';
      const re = new RegExp(pattern, safeFlags);
      const matches: RegExpExecArray[] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard++ < 500) {
        matches.push(m);
        if (m[0].length === 0) re.lastIndex++;
      }
      let cursor = 0;
      let html = '';
      for (const item of matches) {
        const idx = item.index ?? 0;
        html += escapeHtml(text.slice(cursor, idx));
        html += `<mark class="tb-mark">${escapeHtml(item[0])}</mark>`;
        cursor = idx + item[0].length;
      }
      html += escapeHtml(text.slice(cursor));
      const userRe = new RegExp(pattern, flags);
      const replaced = text.replace(userRe, replaceWith);
      return { error: '', matches, replaced, highlighted: html };
    } catch (e) {
      return { error: (e as Error).message, matches: [], replaced: '', highlighted: escapeHtml(text) };
    }
  }, [pattern, flags, text, replaceWith]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {REGEX_PRESETS.map((p) => (
          <button
            key={p.label}
            className="bz-btn bz-btn--sm"
            onClick={() => {
              setPattern(p.pattern);
              setFlags(p.flags);
              setText(p.sample);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>正则表达式</span>
          <input className="bz-input bz-mono" value={pattern} onChange={(e) => setPattern(e.target.value)} />
        </label>
        <div className="tb-field">
          <span>修饰符 Flags</span>
          <div className="tb-row">
            {['g', 'i', 'm', 's', 'u'].map((f) => (
              <button
                key={f}
                className={`bz-btn bz-btn--sm ${flags.includes(f) ? 'bz-btn--primary' : ''}`}
                onClick={() => toggleFlag(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>
      {result.error && <div className="tb-err">语法错误：{result.error}</div>}
      <label className="tb-field">
        <span>测试文本</span>
        <textarea className="bz-input tb-ta bz-mono" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="tb-box">
        <div className="tb-box-hd">
          <span>匹配高亮</span>
          <span className="bz-tag bz-tag--jade">命中 {result.matches.length} 处</span>
        </div>
        <div className="tb-pre bz-mono" dangerouslySetInnerHTML={{ __html: result.highlighted }} />
      </div>
      {result.matches.length > 0 && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>捕获明细</span></div>
          <div className="tb-list">
            {result.matches.slice(0, 30).map((m, i) => (
              <div key={i} className="tb-kv">
                <span className="bz-mono tb-muted">#{i + 1} @{m.index}</span>
                <span className="bz-mono">{m[0]}</span>
                {m.length > 1 && (
                  <span className="bz-mono tb-muted">分组: {m.slice(1).map((g) => JSON.stringify(g)).join(', ')}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>替换为（支持 $&amp; / $1）</span>
          <input className="bz-input bz-mono" value={replaceWith} onChange={(e) => setReplaceWith(e.target.value)} />
        </label>
        <div className="tb-field">
          <span>替换结果</span>
          <div className="tb-pre bz-mono">{result.replaced}</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   2. 时间戳转换 (timestamp)
   ============================================================ */
function TimestampTool() {
  const [now, setNow] = useState(() => Date.now());
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [unit, setUnit] = useState<'s' | 'ms'>('s');
  const [dateInput, setDateInput] = useState(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  });
  const [copied, setCopied] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parsedFromTs = useMemo(() => {
    const n = Number(tsInput.trim());
    if (!Number.isFinite(n)) return null;
    const ms = unit === 's' ? n * 1000 : n;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      local: d.toLocaleString('zh-CN', { hour12: false }),
      iso: d.toISOString(),
      utc: d.toUTCString()
    };
  }, [tsInput, unit]);

  const parsedFromDate = useMemo(() => {
    const d = new Date(dateInput.trim().replace(/-/g, '/'));
    if (Number.isNaN(d.getTime())) return null;
    return { s: Math.floor(d.getTime() / 1000), ms: d.getTime() };
  }, [dateInput]);

  const doCopy = async (val: string, label: string) => {
    await copyText(val);
    setCopied(label);
    setTimeout(() => setCopied(''), 1400);
  };

  return (
    <div className="tb-stack">
      <div className="tb-stat-row">
        <div className="tb-stat">
          <small>当前 Unix 秒</small>
          <strong className="bz-mono">{Math.floor(now / 1000)}</strong>
          <button className="bz-btn bz-btn--sm" onClick={() => doCopy(String(Math.floor(now / 1000)), 's')}>
            {copied === 's' ? '已复制' : '复制秒'}
          </button>
        </div>
        <div className="tb-stat">
          <small>当前毫秒</small>
          <strong className="bz-mono">{now}</strong>
          <button className="bz-btn bz-btn--sm" onClick={() => doCopy(String(now), 'ms')}>
            {copied === 'ms' ? '已复制' : '复制毫秒'}
          </button>
        </div>
        <div className="tb-stat">
          <small>本地时间</small>
          <strong className="bz-mono">{new Date(now).toLocaleString('zh-CN', { hour12: false })}</strong>
        </div>
      </div>

      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-box-hd"><span>时间戳 → 日期时间</span></div>
          <div className="tb-row">
            <input className="bz-input bz-mono" value={tsInput} onChange={(e) => setTsInput(e.target.value)} />
            <select className="bz-input" style={{ width: 96 }} value={unit} onChange={(e) => setUnit(e.target.value as 's' | 'ms')}>
              <option value="s">秒 (s)</option>
              <option value="ms">毫秒 (ms)</option>
            </select>
          </div>
          {parsedFromTs ? (
            <div className="tb-list" style={{ marginTop: 10 }}>
              <div className="tb-kv"><span className="tb-muted">本地</span><span className="bz-mono">{parsedFromTs.local}</span></div>
              <div className="tb-kv"><span className="tb-muted">ISO 8601</span><span className="bz-mono">{parsedFromTs.iso}</span></div>
              <div className="tb-kv"><span className="tb-muted">UTC</span><span className="bz-mono">{parsedFromTs.utc}</span></div>
            </div>
          ) : (
            <div className="tb-err" style={{ marginTop: 8 }}>请输入有效的数字时间戳</div>
          )}
        </div>

        <div className="tb-box">
          <div className="tb-box-hd"><span>日期时间 → 时间戳</span></div>
          <input className="bz-input bz-mono" value={dateInput} onChange={(e) => setDateInput(e.target.value)} placeholder="YYYY-MM-DD HH:mm:ss" />
          {parsedFromDate ? (
            <div className="tb-list" style={{ marginTop: 10 }}>
              <div className="tb-kv">
                <span className="tb-muted">秒 (s)</span>
                <span className="bz-mono">{parsedFromDate.s}</span>
                <button className="bz-btn bz-btn--sm" onClick={() => doCopy(String(parsedFromDate.s), 'ds')}>复制</button>
              </div>
              <div className="tb-kv">
                <span className="tb-muted">毫秒 (ms)</span>
                <span className="bz-mono">{parsedFromDate.ms}</span>
                <button className="bz-btn bz-btn--sm" onClick={() => doCopy(String(parsedFromDate.ms), 'dms')}>复制</button>
              </div>
            </div>
          ) : (
            <div className="tb-err" style={{ marginTop: 8 }}>无法识别该日期格式，推荐 YYYY-MM-DD HH:mm:ss</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   3. Crontab 时间计算 (crontab)
   ============================================================ */
function parseCronField(expr: string, min: number, max: number): Set<number> | null {
  const out = new Set<number>();
  for (const part of expr.split(',')) {
    const [rangeStr, stepStr] = part.trim().split('/');
    const step = stepStr ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) return null;
    let start = min;
    let end = max;
    if (rangeStr === '*') {
      // full range
    } else if (rangeStr.includes('-')) {
      const [a, b] = rangeStr.split('-').map(Number);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) return null;
      start = a;
      end = b;
    } else {
      const v = Number(rangeStr);
      if (!Number.isInteger(v) || v < min || v > max) return null;
      start = v;
      end = stepStr ? max : v;
    }
    for (let i = start; i <= end; i += step) out.add(i);
  }
  return out.size ? out : null;
}

function nextCronRuns(expr: string, count = 10): { error?: string; dates: Date[] } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return { error: '请输入标准 5 段 Crontab：分 时 日 月 周', dates: [] };
  const [mF, hF, domF, monF, dowF] = parts;
  const mins = parseCronField(mF, 0, 59);
  const hours = parseCronField(hF, 0, 23);
  const doms = parseCronField(domF, 1, 31);
  const mons = parseCronField(monF, 1, 12);
  const dowsRaw = parseCronField(dowF, 0, 7);
  if (!mins || !hours || !doms || !mons || !dowsRaw) {
    return { error: '表达式字段范围或步长不合法', dates: [] };
  }
  const dows = new Set<number>();
  dowsRaw.forEach((d) => dows.add(d === 7 ? 0 : d));
  const domWild = domF === '*';
  const dowWild = dowF === '*';

  const dates: Date[] = [];
  const cur = new Date();
  cur.setSeconds(0, 0);
  cur.setMinutes(cur.getMinutes() + 1);
  const limit = new Date(cur.getTime() + 366 * 24 * 3600 * 1000);

  let guard = 0;
  while (dates.length < count && cur <= limit && guard++ < 600000) {
    if (!mons.has(cur.getMonth() + 1)) {
      cur.setMonth(cur.getMonth() + 1, 1);
      cur.setHours(0, 0, 0, 0);
      continue;
    }
    const domMatch = doms.has(cur.getDate());
    const dowMatch = dows.has(cur.getDay());
    const dayOk = domWild && dowWild ? true : domWild ? dowMatch : dowWild ? domMatch : domMatch || dowMatch;
    if (!dayOk) {
      cur.setDate(cur.getDate() + 1);
      cur.setHours(0, 0, 0, 0);
      continue;
    }
    if (!hours.has(cur.getHours())) {
      cur.setHours(cur.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (mins.has(cur.getMinutes())) {
      dates.push(new Date(cur));
    }
    cur.setMinutes(cur.getMinutes() + 1);
  }
  return { dates };
}

function CrontabTool() {
  const [expr, setExpr] = useState('*/15 9-18 * * 1-5');
  const presets = [
    { label: '每分钟', v: '* * * * *' },
    { label: '每 15 分钟(工作日)', v: '*/15 9-18 * * 1-5' },
    { label: '每天 02:30', v: '30 2 * * *' },
    { label: '每周一 09:00', v: '0 9 * * 1' },
    { label: '每月 1 号零点', v: '0 0 1 * *' }
  ];
  const res = useMemo(() => nextCronRuns(expr, 10), [expr]);
  const weekNames = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {presets.map((p) => (
          <button key={p.label} className="bz-btn bz-btn--sm" onClick={() => setExpr(p.v)}>{p.label}</button>
        ))}
      </div>
      <label className="tb-field">
        <span>Crontab 表达式（分 时 日 月 周）</span>
        <input className="bz-input bz-mono" value={expr} onChange={(e) => setExpr(e.target.value)} />
      </label>
      {res.error ? (
        <div className="tb-err">{res.error}</div>
      ) : (
        <div className="tb-box">
          <div className="tb-box-hd"><span>最近 10 次触发时间</span></div>
          <div className="tb-list">
            {res.dates.map((d, i) => (
              <div key={i} className="tb-kv">
                <span className="bz-mono tb-muted">#{i + 1}</span>
                <span className="bz-mono">{d.toLocaleString('zh-CN', { hour12: false })}</span>
                <span className="bz-tag">周{weekNames[d.getDay()]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   4. 文本对比 Diff (diff)
   ============================================================ */
interface DiffLine {
  type: 'same' | 'add' | 'del';
  text: string;
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split(/\r?\n/);
  const b = bText.split(/\r?\n/);
  const m = a.length;
  const n = b.length;
  // Guard huge inputs
  if (m * n > 250000) {
    return [
      ...a.map((t) => ({ type: 'del' as const, text: t })),
      ...b.map((t) => ({ type: 'add' as const, text: t }))
    ];
  }
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const res: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      res.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ type: 'del', text: a[i] });
      i++;
    } else {
      res.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < m) res.push({ type: 'del', text: a[i++] });
  while (j < n) res.push({ type: 'add', text: b[j++] });
  return res;
}

function DiffTool() {
  const [left, setLeft] = useState('server {\n  listen 80;\n  server_name demo.local;\n  gzip off;\n}');
  const [right, setRight] = useState('server {\n  listen 5050;\n  server_name bozhou.dev;\n  gzip on;\n  gzip_types text/css application/javascript;\n}');

  const lines = useMemo(() => computeLineDiff(left, right), [left, right]);
  const added = lines.filter((l) => l.type === 'add').length;
  const removed = lines.filter((l) => l.type === 'del').length;

  return (
    <div className="tb-stack">
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>原文本 (Old)</span>
          <textarea className="bz-input tb-ta bz-mono" rows={7} value={left} onChange={(e) => setLeft(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>新文本 (New)</span>
          <textarea className="bz-input tb-ta bz-mono" rows={7} value={right} onChange={(e) => setRight(e.target.value)} />
        </label>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd">
          <span>行级差异结果</span>
          <div className="tb-row">
            <span className="bz-tag bz-tag--jade">+{added} 新增</span>
            <span className="bz-tag bz-tag--lamp">-{removed} 删除</span>
          </div>
        </div>
        <div className="tb-diff bz-mono">
          {lines.map((l, idx) => (
            <div key={idx} className={`tb-diff-row tb-diff--${l.type}`}>
              <span className="tb-diff-sign">{l.type === 'add' ? '+' : l.type === 'del' ? '-' : ' '}</span>
              <span>{l.text || ' '}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   5. YAML ⇄ JSON 工具 (yaml)
   ============================================================ */
function YamlTool() {
  const [yamlText, setYamlText] = useState('studio: 泊舟软件开发工作室\nport: 5050\nfeatures:\n  - 简谱工作台\n  - 本地开发者工具箱\nprivate: false\n');
  const [jsonText, setJsonText] = useState('');
  const [err, setErr] = useState('');

  const yamlToJson = () => {
    try {
      const obj = yaml.load(yamlText);
      setJsonText(JSON.stringify(obj, null, 2));
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const jsonToYaml = () => {
    try {
      const obj = JSON.parse(jsonText);
      setYamlText(yaml.dump(obj, { indent: 2, lineWidth: 120 }));
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const formatYaml = () => {
    try {
      const obj = yaml.load(yamlText);
      setYamlText(yaml.dump(obj, { indent: 2, lineWidth: 120 }));
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={yamlToJson}>YAML → JSON</button>
        <button className="bz-btn bz-btn--sm" onClick={jsonToYaml}>JSON → YAML</button>
        <button className="bz-btn bz-btn--sm" onClick={formatYaml}>格式化 YAML</button>
      </div>
      {err && <div className="tb-err">{err}</div>}
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>YAML</span>
          <textarea className="bz-input tb-ta bz-mono" rows={11} value={yamlText} onChange={(e) => setYamlText(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>JSON</span>
          <textarea className="bz-input tb-ta bz-mono" rows={11} value={jsonText} onChange={(e) => setJsonText(e.target.value)} placeholder="点击上方按钮转换…" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   6. XML 格式化与压缩 (xml)
   ============================================================ */
function prettyXml(xml: string, indentStr = '  '): { out?: string; err?: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml.trim(), 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) return { err: parseErr.textContent || 'XML 解析失败' };

  const tokens = xml
    .replace(/>\s+</g, '><')
    .trim()
    .replace(/(>)(<)(\/*)/g, '$1\n$2$3')
    .split('\n');

  let depth = 0;
  const lines: string[] = [];
  for (const raw of tokens) {
    const line = raw.trim();
    if (!line) continue;
    if (/^<\/\w/.test(line)) {
      depth = Math.max(0, depth - 1);
      lines.push(indentStr.repeat(depth) + line);
    } else if (/^<\w[^>]*[^/]>$/.test(line) && !line.includes('</')) {
      lines.push(indentStr.repeat(depth) + line);
      depth++;
    } else {
      lines.push(indentStr.repeat(depth) + line);
    }
  }
  return { out: lines.join('\n') };
}

function XmlTool() {
  const [input, setInput] = useState('<hub name="bozhou"><tool id="1">简谱</tool><tool id="2">工具箱</tool></hub>');
  const [output, setOutput] = useState('');
  const [err, setErr] = useState('');

  const handleFormat = () => {
    const r = prettyXml(input);
    if (r.err) {
      setErr(r.err);
    } else {
      setErr('');
      setOutput(r.out || '');
    }
  };

  const handleMinify = () => {
    const r = prettyXml(input);
    if (r.err) {
      setErr(r.err);
    } else {
      setErr('');
      setOutput(input.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim());
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={handleFormat}>校验并格式化</button>
        <button className="bz-btn bz-btn--sm" onClick={handleMinify}>压缩单行</button>
        {output && <button className="bz-btn bz-btn--sm" onClick={() => copyText(output)}>复制结果</button>}
      </div>
      {err && <div className="tb-err">{err}</div>}
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>XML 输入</span>
          <textarea className="bz-input tb-ta bz-mono" rows={10} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>输出结果</span>
          <textarea className="bz-input tb-ta bz-mono" rows={10} readOnly value={output} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   7. SQL / CSS / HTML / JS 轻量格式化 (code-fmt)
   ============================================================ */
function formatSql(sql: string): string {
  const kw = ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'];
  let s = sql.replace(/\s+/g, ' ').trim();
  for (const k of kw) {
    const re = new RegExp(`\\b${k.replace(/ /g, '\\s+')}\\b`, 'gi');
    s = s.replace(re, `\n${k}`);
  }
  return s.replace(/,\s*/g, ',\n  ').trim();
}

function formatBraceCode(code: string): string {
  let out = '';
  let depth = 0;
  let inStr: string | null = null;
  const clean = code.replace(/\r\n/g, '\n');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inStr) {
      out += ch;
      if (ch === inStr && clean[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch;
      out += ch;
    } else if (ch === '{') {
      depth++;
      out += ' {\n' + '  '.repeat(depth);
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      out = out.trimEnd() + '\n' + '  '.repeat(depth) + '}\n' + '  '.repeat(depth);
    } else if (ch === ';') {
      out += ';\n' + '  '.repeat(depth);
    } else if (ch === '\n' || ch === '\t') {
      if (!out.endsWith('\n') && !out.endsWith(' ')) out += ' ';
    } else {
      out += ch;
    }
  }
  return out
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
    .join('\n')
    .trim();
}

function formatHtmlSimple(html: string): string {
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const tokens = html.replace(/>\s+</g, '><').trim().replace(/(>)(<)/g, '$1\n$2').split('\n');
  let depth = 0;
  const out: string[] = [];
  for (const raw of tokens) {
    const t = raw.trim();
    if (!t) continue;
    if (/^<\//.test(t)) {
      depth = Math.max(0, depth - 1);
      out.push('  '.repeat(depth) + t);
    } else {
      out.push('  '.repeat(depth) + t);
      const m = t.match(/^<([a-zA-Z0-9-]+)/);
      if (m && !voidTags.has(m[1].toLowerCase()) && !t.endsWith('/>') && !t.includes(`</${m[1]}>`)) {
        depth++;
      }
    }
  }
  return out.join('\n');
}

function CodeFmtTool() {
  const [lang, setLang] = useState<'sql' | 'css' | 'html' | 'js'>('sql');
  const [code, setCode] = useState('select u.id, u.name, count(o.id) as orders from users u left join orders o on u.id = o.user_id where u.active = 1 group by u.id order by orders desc limit 20;');
  const [out, setOut] = useState('');

  const runFormat = () => {
    if (lang === 'sql') setOut(formatSql(code));
    else if (lang === 'html') setOut(formatHtmlSimple(code));
    else setOut(formatBraceCode(code));
  };

  const runMinify = () => {
    setOut(code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim());
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {(['sql', 'css', 'html', 'js'] as const).map((l) => (
          <button key={l} className={`bz-btn bz-btn--sm ${lang === l ? 'bz-btn--primary' : ''}`} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runFormat}>美化格式化</button>
        <button className="bz-btn bz-btn--sm" onClick={runMinify}>压缩单行</button>
        {out && <button className="bz-btn bz-btn--sm" onClick={() => copyText(out)}>复制结果</button>}
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>输入代码</span>
          <textarea className="bz-input tb-ta bz-mono" rows={10} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>处理结果</span>
          <textarea className="bz-input tb-ta bz-mono" rows={10} readOnly value={out} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   8. cURL 命令转代码 (curl)
   ============================================================ */
function parseCurl(cmd: string) {
  const cleaned = cmd.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  const re = /'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    tokens.push(m[1] ?? (m[2] !== undefined ? m[2].replace(/\\"/g, '"') : m[3]));
  }
  let url = '';
  let method = '';
  const headers: Record<string, string> = {};
  let data = '';
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'curl') continue;
    if (t === '-X' || t === '--request') {
      method = (tokens[++i] || 'GET').toUpperCase();
    } else if (t === '-H' || t === '--header') {
      const h = tokens[++i] || '';
      const idx = h.indexOf(':');
      if (idx > 0) headers[h.slice(0, idx).trim()] = h.slice(idx + 1).trim();
    } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') {
      data = tokens[++i] || '';
      if (!method) method = 'POST';
    } else if (/^https?:\/\//i.test(t)) {
      url = t;
    }
  }
  if (!method) method = 'GET';
  return { url, method, headers, data };
}

function CurlTool() {
  const [curlInput, setCurlInput] = useState(
    `curl -X POST 'https://api.example.com/v1/items' \\\n  -H 'Content-Type: application/json' \\\n  -H 'Authorization: Bearer demo-token' \\\n  -d '{"name":"bozhou","count":3}'`
  );
  const [target, setTarget] = useState<'fetch' | 'axios' | 'python' | 'go'>('fetch');

  const generated = useMemo(() => {
    const p = parseCurl(curlInput);
    if (!p.url) return '// 未检测到 http(s):// URL，请检查 cURL 命令';
    if (target === 'fetch') {
      const opts: Record<string, unknown> = { method: p.method };
      if (Object.keys(p.headers).length) opts.headers = p.headers;
      if (p.data) opts.body = p.data;
      return `const res = await fetch(${JSON.stringify(p.url)}, ${JSON.stringify(opts, null, 2)});\nconst text = await res.text();\nconsole.log(res.status, text);`;
    }
    if (target === 'axios') {
      const cfg: Record<string, unknown> = { method: p.method.toLowerCase(), url: p.url };
      if (Object.keys(p.headers).length) cfg.headers = p.headers;
      if (p.data) {
        try {
          cfg.data = JSON.parse(p.data);
        } catch {
          cfg.data = p.data;
        }
      }
      return `import axios from 'axios';\n\nconst { data } = await axios(${JSON.stringify(cfg, null, 2)});\nconsole.log(data);`;
    }
    if (target === 'python') {
      const hLines = Object.entries(p.headers)
        .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
        .join('\n');
      return `import requests\n\nurl = ${JSON.stringify(p.url)}\nheaders = {\n${hLines}\n}\n${p.data ? `data = ${JSON.stringify(p.data)}\n` : ''}resp = requests.request(${JSON.stringify(p.method)}, url, headers=headers${p.data ? ', data=data' : ''})\nprint(resp.status_code, resp.text)`;
    }
    const hGo = Object.entries(p.headers)
      .map(([k, v]) => `  req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`)
      .join('\n');
    return `package main\n\nimport (\n  "fmt"\n  "io"\n  "net/http"\n  "strings"\n)\n\nfunc main() {\n  body := strings.NewReader(${JSON.stringify(p.data)})\n  req, _ := http.NewRequest(${JSON.stringify(p.method)}, ${JSON.stringify(p.url)}, body)\n${hGo}\n  resp, err := http.DefaultClient.Do(req)\n  if err != nil { panic(err) }\n  defer resp.Body.Close()\n  b, _ := io.ReadAll(resp.Body)\n  fmt.Println(resp.StatusCode, string(b))\n}`;
  }, [curlInput, target]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {(['fetch', 'axios', 'python', 'go'] as const).map((t) => (
          <button key={t} className={`bz-btn bz-btn--sm ${target === t ? 'bz-btn--primary' : ''}`} onClick={() => setTarget(t)}>
            {t.toUpperCase()}
          </button>
        ))}
        <button className="bz-btn bz-btn--sm" onClick={() => copyText(generated)}>复制代码</button>
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>cURL 命令</span>
          <textarea className="bz-input tb-ta bz-mono" rows={9} value={curlInput} onChange={(e) => setCurlInput(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>生成代码 ({target})</span>
          <textarea className="bz-input tb-ta bz-mono" rows={9} readOnly value={generated} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   9. WebSocket 测试工具 (wstester)
   ============================================================ */
function WsTesterTool() {
  const [url, setUrl] = useState('wss://echo.websocket.events');
  const [status, setStatus] = useState<'closed' | 'connecting' | 'open'>('closed');
  const [msg, setMsg] = useState('{"hello":"bozhou"}');
  const [logs, setLogs] = useState<Array<{ time: string; dir: string; text: string }>>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const pushLog = (dir: string, text: string) => {
    const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    setLogs((prev) => [{ time, dir, text }, ...prev.slice(0, 99)]);
  };

  useEffect(() => () => wsRef.current?.close(), []);

  const connect = () => {
    wsRef.current?.close();
    try {
      setStatus('connecting');
      const ws = new WebSocket(url.trim());
      wsRef.current = ws;
      ws.onopen = () => {
        setStatus('open');
        pushLog('SYS', `已连接到 ${url}`);
      };
      ws.onmessage = (e) => pushLog('RECV', typeof e.data === 'string' ? e.data : '[Binary Frame]');
      ws.onerror = () => pushLog('ERR', '连接发生错误（请检查协议/CORS/防火墙）');
      ws.onclose = (e) => {
        setStatus('closed');
        pushLog('SYS', `连接已关闭 (code=${e.code})`);
      };
    } catch (e) {
      setStatus('closed');
      pushLog('ERR', (e as Error).message);
    }
  };

  const send = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(msg);
    pushLog('SEND', msg);
  };

  return (
    <div className="tb-stack">
      <div className="tb-row">
        <input className="bz-input bz-mono" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="wss://..." />
        {status === 'open' ? (
          <button className="bz-btn bz-btn--sm" onClick={() => wsRef.current?.close()}>断开</button>
        ) : (
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={connect}>连接</button>
        )}
        <span className={`bz-tag ${status === 'open' ? 'bz-tag--jade' : ''}`}>{status}</span>
      </div>
      <div className="tb-row">
        <input className="bz-input bz-mono" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="输入待发送消息" />
        <button className="bz-btn bz-btn--primary bz-btn--sm" disabled={status !== 'open'} onClick={send}>发送</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setLogs([])}>清空日志</button>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd"><span>消息日志</span></div>
        <div className="tb-list bz-mono" style={{ maxHeight: 280, overflow: 'auto' }}>
          {logs.length === 0 ? <div className="tb-muted">尚未建立连接</div> : logs.map((l, i) => (
            <div key={i} className="tb-kv">
              <span className="tb-muted">{l.time}</span>
              <span className={`bz-tag ${l.dir === 'RECV' ? 'bz-tag--jade' : l.dir === 'ERR' ? 'bz-tag--lamp' : ''}`}>{l.dir}</span>
              <span style={{ wordBreak: 'break-all' }}>{l.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   10. CIDR 子网计算器 (cidr)
   ============================================================ */
function ipToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const v = Number(p);
    if (v < 0 || v > 255) return null;
    num = ((num << 8) | v) >>> 0;
  }
  return num;
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function CidrTool() {
  const [input, setInput] = useState('192.168.10.25/24');
  const parsed = useMemo(() => {
    const [ipStr, prefixStr] = input.trim().split('/');
    const ip = ipToInt(ipStr || '');
    const prefix = Number(prefixStr);
    if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? total : Math.max(0, total - 2);
    const first = prefix >= 31 ? network : (network + 1) >>> 0;
    const last = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
    return {
      network: `${intToIp(network)}/${prefix}`,
      mask: intToIp(mask),
      wildcard: intToIp(wildcard),
      broadcast: intToIp(broadcast),
      range: `${intToIp(first)} ~ ${intToIp(last)}`,
      total: total.toLocaleString(),
      usable: usable.toLocaleString(),
      binaryMask: mask.toString(2).padStart(32, '0').replace(/(.{8})/g, '$1.').slice(0, -1)
    };
  }, [input]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {['192.168.1.10/24', '10.0.0.1/8', '172.16.5.20/20', '203.0.113.10/29'].map((ex) => (
          <button key={ex} className="bz-btn bz-btn--sm" onClick={() => setInput(ex)}>{ex}</button>
        ))}
      </div>
      <label className="tb-field">
        <span>IPv4 / CIDR</span>
        <input className="bz-input bz-mono" value={input} onChange={(e) => setInput(e.target.value)} />
      </label>
      {parsed ? (
        <div className="tb-box">
          <div className="tb-list">
            <div className="tb-kv"><span className="tb-muted">网络地址</span><span className="bz-mono">{parsed.network}</span></div>
            <div className="tb-kv"><span className="tb-muted">子网掩码</span><span className="bz-mono">{parsed.mask}</span></div>
            <div className="tb-kv"><span className="tb-muted">反掩码 (Wildcard)</span><span className="bz-mono">{parsed.wildcard}</span></div>
            <div className="tb-kv"><span className="tb-muted">广播地址</span><span className="bz-mono">{parsed.broadcast}</span></div>
            <div className="tb-kv"><span className="tb-muted">可用主机范围</span><span className="bz-mono">{parsed.range}</span></div>
            <div className="tb-kv"><span className="tb-muted">总地址数 / 可用主机</span><span className="bz-mono">{parsed.total} / {parsed.usable}</span></div>
            <div className="tb-kv"><span className="tb-muted">掩码二进制</span><span className="bz-mono">{parsed.binaryMask}</span></div>
          </div>
        </div>
      ) : (
        <div className="tb-err">请输入合法的 IPv4 CIDR，如 192.168.1.0/24</div>
      )}
    </div>
  );
}

/* ============================================================
   11. UUID / 随机字符串 / htpasswd (uuid)
   ============================================================ */
function makeUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function UuidTool() {
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [noDash, setNoDash] = useState(false);
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, makeUuidV4));

  const [pwdLen, setPwdLen] = useState(20);
  const [charset, setCharset] = useState({ lower: true, upper: true, num: true, sym: true });
  const [randStr, setRandStr] = useState('');

  const [htUser, setHtUser] = useState('admin');
  const [htPass, setHtPass] = useState('bozhou2026');
  const [htOut, setHtOut] = useState('');

  const genUuids = () => {
    const n = Math.min(50, Math.max(1, count));
    setUuids(
      Array.from({ length: n }, () => {
        let u = makeUuidV4();
        if (noDash) u = u.replace(/-/g, '');
        if (upper) u = u.toUpperCase();
        return u;
      })
    );
  };

  const genRandom = () => {
    let pool = '';
    if (charset.lower) pool += 'abcdefghijklmnopqrstuvwxyz';
    if (charset.upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (charset.num) pool += '0123456789';
    if (charset.sym) pool += '!@#$%^&*()-_=+[]{}';
    if (!pool) return;
    const arr = new Uint32Array(Math.min(128, Math.max(4, pwdLen)));
    crypto.getRandomValues(arr);
    setRandStr(Array.from(arr, (x) => pool[x % pool.length]).join(''));
  };

  const genHtpasswd = async () => {
    const enc = new TextEncoder().encode(htPass);
    const hashBuf = await crypto.subtle.digest('SHA-1', enc);
    const b64 = btoa(String.fromCharCode(...new Uint8Array(hashBuf)));
    const basic = btoa(`${htUser}:${htPass}`);
    setHtOut(`# Apache / Nginx htpasswd (SHA-1)\n${htUser}:{SHA}${b64}\n\n# HTTP Basic Authorization Header\nAuthorization: Basic ${basic}`);
  };

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>UUID v4 批量生成</span></div>
        <div className="tb-row tb-wrap">
          <input className="bz-input" style={{ width: 78 }} type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          <label className="tb-chk"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> 大写</label>
          <label className="tb-chk"><input type="checkbox" checked={noDash} onChange={(e) => setNoDash(e.target.checked)} /> 去连字符</label>
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={genUuids}>重新生成</button>
          <button className="bz-btn bz-btn--sm" onClick={() => copyText(uuids.join('\n'))}>复制全部</button>
        </div>
        <pre className="tb-pre bz-mono" style={{ marginTop: 10 }}>{uuids.join('\n')}</pre>
      </div>

      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-box-hd"><span>高强度随机密码</span></div>
          <div className="tb-row tb-wrap">
            <input className="bz-input" style={{ width: 74 }} type="number" min={4} max={128} value={pwdLen} onChange={(e) => setPwdLen(Number(e.target.value))} />
            <label className="tb-chk"><input type="checkbox" checked={charset.lower} onChange={(e) => setCharset({ ...charset, lower: e.target.checked })} /> a-z</label>
            <label className="tb-chk"><input type="checkbox" checked={charset.upper} onChange={(e) => setCharset({ ...charset, upper: e.target.checked })} /> A-Z</label>
            <label className="tb-chk"><input type="checkbox" checked={charset.num} onChange={(e) => setCharset({ ...charset, num: e.target.checked })} /> 0-9</label>
            <label className="tb-chk"><input type="checkbox" checked={charset.sym} onChange={(e) => setCharset({ ...charset, sym: e.target.checked })} /> 符号</label>
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={genRandom}>生成</button>
          </div>
          {randStr && (
            <div className="tb-row" style={{ marginTop: 10 }}>
              <input className="bz-input bz-mono" readOnly value={randStr} />
              <button className="bz-btn bz-btn--sm" onClick={() => copyText(randStr)}>复制</button>
            </div>
          )}
        </div>

        <div className="tb-box">
          <div className="tb-box-hd"><span>htpasswd / Basic Auth 生成</span></div>
          <div className="tb-row">
            <input className="bz-input" value={htUser} onChange={(e) => setHtUser(e.target.value)} placeholder="用户名" />
            <input className="bz-input" value={htPass} onChange={(e) => setHtPass(e.target.value)} placeholder="密码" />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={genHtpasswd}>生成</button>
          </div>
          {htOut && <pre className="tb-pre bz-mono" style={{ marginTop: 10 }}>{htOut}</pre>}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   12. ASCII 表格 & Shield SVG 徽章生成 (ascii-table)
   ============================================================ */
function AsciiTableTool() {
  const [csv, setCsv] = useState('工具,分类,状态\nJSON 工作台,开发,已上线\nPDF 工具箱,文档,纯本地\n节拍器,音乐,WebAudio');
  const [style, setStyle] = useState<'ascii' | 'markdown'>('ascii');
  const [badgeLeft, setBadgeLeft] = useState('Bozhou Hub');
  const [badgeRight, setBadgeRight] = useState('v1.0 local');
  const [badgeColor, setBadgeColor] = useState('#3b8f94');

  const tableOut = useMemo(() => {
    const rows = csv
      .trim()
      .split(/\r?\n/)
      .map((r) => r.split(/[,\t]/).map((c) => c.trim()));
    if (!rows.length) return '';
    const cols = Math.max(...rows.map((r) => r.length));
    const widthOf = (s: string) => Array.from(s).reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0);
    const pad = (s: string, w: number) => s + ' '.repeat(Math.max(0, w - widthOf(s)));
    const widths = Array.from({ length: cols }, (_, ci) => Math.max(3, ...rows.map((r) => widthOf(r[ci] || ''))));
    if (style === 'markdown') {
      const head = `| ${widths.map((w, ci) => pad(rows[0][ci] || '', w)).join(' | ')} |`;
      const sep = `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`;
      const body = rows.slice(1).map((r) => `| ${widths.map((w, ci) => pad(r[ci] || '', w)).join(' | ')} |`);
      return [head, sep, ...body].join('\n');
    }
    const border = '+' + widths.map((w) => '-'.repeat(w + 2)).join('+') + '+';
    const fmt = (r: string[]) => '| ' + widths.map((w, ci) => pad(r[ci] || '', w)).join(' | ') + ' |';
    return [border, fmt(rows[0]), border, ...rows.slice(1).map(fmt), border].join('\n');
  }, [csv, style]);

  const badgeSvg = useMemo(() => {
    const lw = Math.max(48, badgeLeft.length * 8 + 18);
    const rw = Math.max(48, badgeRight.length * 8 + 18);
    const w = lw + rw;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" role="img"><rect width="${lw}" height="24" rx="4" fill="#182536"/><rect x="${lw - 4}" width="${rw + 4}" height="24" rx="4" fill="${badgeColor}"/><g fill="#eef6f6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="600"><text x="${lw / 2}" y="16">${escapeHtml(badgeLeft)}</text><text x="${lw + rw / 2}" y="16">${escapeHtml(badgeRight)}</text></g></svg>`;
  }, [badgeLeft, badgeRight, badgeColor]);

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd">
          <span>CSV / TSV → ASCII &amp; Markdown 表格</span>
          <div className="tb-row">
            <button className={`bz-btn bz-btn--sm ${style === 'ascii' ? 'bz-btn--primary' : ''}`} onClick={() => setStyle('ascii')}>ASCII 框线</button>
            <button className={`bz-btn bz-btn--sm ${style === 'markdown' ? 'bz-btn--primary' : ''}`} onClick={() => setStyle('markdown')}>Markdown</button>
            <button className="bz-btn bz-btn--sm" onClick={() => copyText(tableOut)}>复制表格</button>
          </div>
        </div>
        <div className="tb-grid-2">
          <textarea className="bz-input tb-ta bz-mono" rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} />
          <pre className="tb-pre bz-mono">{tableOut}</pre>
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>本地 Shield SVG 徽章生成</span></div>
        <div className="tb-row tb-wrap">
          <input className="bz-input" style={{ maxWidth: 160 }} value={badgeLeft} onChange={(e) => setBadgeLeft(e.target.value)} placeholder="左侧文字" />
          <input className="bz-input" style={{ maxWidth: 160 }} value={badgeRight} onChange={(e) => setBadgeRight(e.target.value)} placeholder="右侧文字" />
          <input type="color" value={badgeColor} onChange={(e) => setBadgeColor(e.target.value)} />
          <button className="bz-btn bz-btn--sm" onClick={() => copyText(badgeSvg)}>复制 SVG</button>
          <button className="bz-btn bz-btn--sm" onClick={() => downloadText(badgeSvg, 'badge.svg', 'image/svg+xml')}>下载 SVG</button>
        </div>
        <div style={{ marginTop: 12 }} dangerouslySetInnerHTML={{ __html: badgeSvg }} />
      </div>
    </div>
  );
}

export default function DevToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'regex': return <RegexTool />;
    case 'timestamp': return <TimestampTool />;
    case 'crontab': return <CrontabTool />;
    case 'diff': return <DiffTool />;
    case 'yaml': return <YamlTool />;
    case 'xml': return <XmlTool />;
    case 'code-fmt': return <CodeFmtTool />;
    case 'curl': return <CurlTool />;
    case 'wstester': return <WsTesterTool />;
    case 'cidr': return <CidrTool />;
    case 'uuid': return <UuidTool />;
    case 'ascii-table': return <AsciiTableTool />;
    default: return <RegexTool />;
  }
}
