import { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { copyText, downloadBlob, downloadText, escapeHtml, formatBytes, loadImageFromFile } from '../helpers';

/* ============================================================
   1. Markdown 实时编辑器 (markdown)
   ============================================================ */
function MarkdownTool() {
  const [md, setMd] = useState(
    `# 泊舟工具箱 · Markdown 笔记\n\n> 以码为舟 · 以心为灯 — 纯本地离线渲染与导出。\n\n## 功能特性\n- 实时分栏预览\n- 一键复制 HTML 代码\n- 导出 \`.md\` 与独立 \`.html\` 文件\n\n\`\`\`ts\nconst hub = { studio: '泊舟软件开发工作室', localOnly: true };\nconsole.log(hub);\n\`\`\`\n`
  );

  const html = useMemo(() => {
    const raw = marked.parse(md, { async: false }) as string;
    return raw.replace(/<script[\s\S]*?<\/script>/gi, '');
  }, [md]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className="bz-btn bz-btn--sm" onClick={() => copyText(html)}>复制 HTML</button>
        <button className="bz-btn bz-btn--sm" onClick={() => downloadText(md, 'document.md', 'text/markdown;charset=utf-8')}>导出 .md</button>
        <button
          className="bz-btn bz-btn--primary bz-btn--sm"
          onClick={() =>
            downloadText(
              `<!doctype html><meta charset="utf-8"><title>Markdown Export</title><style>body{max-width:780px;margin:40px auto;font-family:system-ui,sans-serif;line-height:1.7;padding:0 20px;color:#1b2430}pre{background:#f3f6fa;padding:12px;border-radius:8px;overflow:auto}blockquote{border-left:3px solid #3b8f94;margin:0;padding-left:12px;color:#556}</style>${html}`,
              'document.html',
              'text/html;charset=utf-8'
            )
          }
        >
          导出 HTML
        </button>
      </div>
      <div className="tb-grid-2">
        <textarea className="bz-input tb-ta bz-mono" rows={16} value={md} onChange={(e) => setMd(e.target.value)} />
        <div className="tb-box tb-md-preview" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

/* ============================================================
   2. 字数统计 & 文本整理 (wordcount)
   ============================================================ */
function WordCountTool() {
  const [text, setText] = useState('泊舟软件开发工作室\nBozhou Software Studio 2026\n以码为舟，以心为灯。\n让技术靠岸，让生活有温度。\n泊舟软件开发工作室');

  const stats = useMemo(() => {
    const chars = text.length;
    const noSpace = text.replace(/\s/g, '').length;
    const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const words = (text.match(/[a-zA-Z0-9_]+/g) || []).length;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const bytes = new TextEncoder().encode(text).length;
    const readMin = Math.max(1, Math.ceil((cjk + words) / 350));
    return { chars, noSpace, cjk, words, lines, bytes, readMin };
  }, [text]);

  const lines = () => text.split(/\r?\n/);

  return (
    <div className="tb-stack">
      <div className="tb-stat-row">
        <div className="tb-stat"><small>总字符</small><strong className="bz-mono">{stats.chars}</strong></div>
        <div className="tb-stat"><small>非空白字符</small><strong className="bz-mono">{stats.noSpace}</strong></div>
        <div className="tb-stat"><small>汉字数</small><strong className="bz-mono">{stats.cjk}</strong></div>
        <div className="tb-stat"><small>英文/数字词</small><strong className="bz-mono">{stats.words}</strong></div>
        <div className="tb-stat"><small>行数 / UTF-8</small><strong className="bz-mono">{stats.lines} / {formatBytes(stats.bytes)}</strong></div>
        <div className="tb-stat"><small>预计阅读</small><strong className="bz-mono">~{stats.readMin} 分钟</strong></div>
      </div>
      <div className="tb-row tb-wrap">
        <button className="bz-btn bz-btn--sm" onClick={() => setText(Array.from(new Set(lines())).join('\n'))}>按行去重</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(lines().filter((l) => l.trim()).join('\n'))}>去除空行</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(lines().sort((a, b) => a.localeCompare(b, 'zh')).join('\n'))}>升序排列</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(lines().reverse().join('\n'))}>行序反转</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(lines().map((l) => l.trim()).join('\n'))}>首尾去空格</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(text.toUpperCase())}>全大写</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setText(text.toLowerCase())}>全小写</button>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => copyText(text)}>复制文本</button>
      </div>
      <textarea className="bz-input tb-ta" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

/* ============================================================
   3. 字幕格式转换 SRT / VTT / LRC + 时间偏移 (subtitle)
   ============================================================ */
interface Cue {
  start: number; // ms
  end: number;   // ms
  text: string;
}

function parseTimeMs(s: string): number {
  const m = s.trim().match(/(?:(\d+):)?(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  const h = Number(m[1] || 0);
  const min = Number(m[2]);
  const sec = Number(m[3]);
  const ms = Number(m[4].padEnd(3, '0').slice(0, 3));
  return ((h * 3600 + min * 60 + sec) * 1000) + ms;
}

function fmtSrtMs(ms: number, dot = false): string {
  const v = Math.max(0, Math.round(ms));
  const h = Math.floor(v / 3600000);
  const m = Math.floor((v % 3600000) / 60000);
  const s = Math.floor((v % 60000) / 1000);
  const rem = v % 1000;
  const p = (n: number, d = 2) => String(n).padStart(d, '0');
  return `${p(h)}:${p(m)}:${p(s)}${dot ? '.' : ','}${p(rem, 3)}`;
}

function fmtLrcMs(ms: number): string {
  const v = Math.max(0, Math.round(ms));
  const m = Math.floor(v / 60000);
  const s = Math.floor((v % 60000) / 1000);
  const cs = Math.floor((v % 1000) / 10);
  return `[${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}]`;
}

function parseSubtitles(raw: string): Cue[] {
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (/^\[\d{2}:\d{2}/.test(text)) {
    const rows = text.split('\n').map((line) => {
      const m = line.match(/^\[(\d+:\d+[.,]\d+)\](.*)$/);
      return m ? { start: parseTimeMs(m[1]), text: m[2].trim() } : null;
    }).filter((x): x is { start: number; text: string } => Boolean(x));
    return rows.map((r, i) => ({
      start: r.start,
      end: rows[i + 1] ? rows[i + 1].start : r.start + 3000,
      text: r.text
    }));
  }
  const blocks = text.replace(/^WEBVTT[^\n]*\n+/, '').split(/\n{2,}/);
  const cues: Cue[] = [];
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx < 0) continue;
    const [a, c] = lines[timeIdx].split('-->');
    cues.push({
      start: parseTimeMs(a),
      end: parseTimeMs(c),
      text: lines.slice(timeIdx + 1).join('\n')
    });
  }
  return cues;
}

function SubtitleTool() {
  const [input, setInput] = useState(
    `1\n00:00:01,000 --> 00:00:04,200\n欢迎来到泊舟软件开发工作室\n\n2\n00:00:04,800 --> 00:00:08,500\n以码为舟，以心为灯`
  );
  const [target, setTarget] = useState<'srt' | 'vtt' | 'lrc' | 'txt'>('vtt');
  const [shiftMs, setShiftMs] = useState(0);

  const output = useMemo(() => {
    const cues = parseSubtitles(input).map((c) => ({
      start: Math.max(0, c.start + shiftMs),
      end: Math.max(0, c.end + shiftMs),
      text: c.text
    }));
    if (!cues.length) return '';
    if (target === 'srt') {
      return cues.map((c, i) => `${i + 1}\n${fmtSrtMs(c.start)} --> ${fmtSrtMs(c.end)}\n${c.text}`).join('\n\n');
    }
    if (target === 'vtt') {
      return 'WEBVTT\n\n' + cues.map((c) => `${fmtSrtMs(c.start, true)} --> ${fmtSrtMs(c.end, true)}\n${c.text}`).join('\n\n');
    }
    if (target === 'lrc') {
      return cues.map((c) => `${fmtLrcMs(c.start)}${c.text.replace(/\n/g, ' ')}`).join('\n');
    }
    return cues.map((c) => c.text).join('\n');
  }, [input, target, shiftMs]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {(['srt', 'vtt', 'lrc', 'txt'] as const).map((fmt) => (
          <button key={fmt} className={`bz-btn bz-btn--sm ${target === fmt ? 'bz-btn--primary' : ''}`} onClick={() => setTarget(fmt)}>
            转为 {fmt.toUpperCase()}
          </button>
        ))}
        <label className="tb-chk">
          时间偏移 (ms)：
          <input className="bz-input bz-mono" style={{ width: 96 }} type="number" step={100} value={shiftMs} onChange={(e) => setShiftMs(Number(e.target.value))} />
        </label>
        <button className="bz-btn bz-btn--sm" onClick={() => downloadText(output, `subtitle.${target}`)}>下载 .{target}</button>
        <button className="bz-btn bz-btn--sm" onClick={() => copyText(output)}>复制</button>
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>源字幕 (自动识别 SRT / VTT / LRC)</span>
          <textarea className="bz-input tb-ta bz-mono" rows={11} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>转换结果 ({target.toUpperCase()})</span>
          <textarea className="bz-input tb-ta bz-mono" rows={11} readOnly value={output} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   4. 在线提词器 (teleprompter)
   ============================================================ */
function TeleprompterTool() {
  const [script, setScript] = useState(
    '大家好，欢迎来到泊舟软件开发工作室。\n\n今天我们演示的是纯本地运行的在线提词器。\n\n你可以自由调节字体大小、滚动速度，以及镜面水平翻转模式。\n\n按下空格键或点击下方按钮，即可随时开始或暂停滚动。\n\n让技术靠岸，让生活有温度！'
  );
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(40);
  const [fontSize, setFontSize] = useState(32);
  const [mirror, setMirror] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (boxRef.current) {
        boxRef.current.scrollTop += speed * dt;
        if (boxRef.current.scrollTop + boxRef.current.clientHeight >= boxRef.current.scrollHeight - 2) {
          setPlaying(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停滚动' : '▶ 开始滚动'}
        </button>
        <button className="bz-btn bz-btn--sm" onClick={() => { setPlaying(false); if (boxRef.current) boxRef.current.scrollTop = 0; }}>回到顶部</button>
        <label className="tb-chk">速度 <input type="range" min={10} max={180} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /> {speed}px/s</label>
        <label className="tb-chk">字号 <input type="range" min={18} max={64} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} /> {fontSize}px</label>
        <label className="tb-chk"><input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> 水平镜像</label>
      </div>
      <div
        ref={boxRef}
        className="tb-prompter"
        style={{ fontSize, transform: mirror ? 'scaleX(-1)' : 'none' }}
      >
        <div style={{ padding: '40px 24px 200px', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{script}</div>
      </div>
      <label className="tb-field">
        <span>编辑台词</span>
        <textarea className="bz-input tb-ta" rows={4} value={script} onChange={(e) => setScript(e.target.value)} />
      </label>
    </div>
  );
}

/* ============================================================
   5. 手持弹幕 (danmu)
   ============================================================ */
function DanmuTool() {
  const [text, setText] = useState('泊舟工作室 · 以码为舟 · 以心为灯');
  const [fg, setFg] = useState('#e6be82');
  const [bg, setBg] = useState('#080d14');
  const [size, setSize] = useState(56);
  const [sec, setSec] = useState(8);
  const stageRef = useRef<HTMLDivElement>(null);

  const goFullscreen = () => {
    stageRef.current?.requestFullscreen?.().catch(() => {});
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input className="bz-input" style={{ flex: 1, minWidth: 220 }} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="tb-chk">文字色 <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /></label>
        <label className="tb-chk">背景色 <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /></label>
        <label className="tb-chk">字号 <input type="range" min={28} max={140} value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
        <label className="tb-chk">周期 <input type="range" min={3} max={20} value={sec} onChange={(e) => setSec(Number(e.target.value))} /> {sec}s</label>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={goFullscreen}>全屏展示</button>
      </div>
      <div ref={stageRef} className="tb-danmu-stage" style={{ background: bg, color: fg, fontSize: size }}>
        <div className="tb-danmu-track" style={{ animationDuration: `${sec}s` }}>{text}</div>
      </div>
    </div>
  );
}

/* ============================================================
   6. 字帖 & 格子纸生成器 (gridpaper)
   ============================================================ */
function GridPaperTool() {
  const [kind, setKind] = useState<'tian' | 'mi' | 'grid' | 'dot' | 'staff'>('tian');
  const [chars, setChars] = useState('以码为舟以心为灯泊舟工作室');
  const [cols, setCols] = useState(10);
  const [rows, setRows] = useState(10);
  const [lineColor, setLineColor] = useState('#3b8f94');

  const svgStr = useMemo(() => {
    const cell = 64;
    const pad = 24;
    const W = cols * cell + pad * 2;
    const H = rows * cell + pad * 2;
    const parts: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
      `<rect width="${W}" height="${H}" fill="#ffffff"/>`
    ];
    if (kind === 'tian' || kind === 'mi') {
      const charList = Array.from(chars.replace(/\s+/g, ''));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = pad + c * cell;
          const y = pad + r * cell;
          parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="${lineColor}" stroke-width="1.2"/>`);
          parts.push(`<line x1="${x + cell / 2}" y1="${y}" x2="${x + cell / 2}" y2="${y + cell}" stroke="${lineColor}" stroke-dasharray="3,3" stroke-opacity="0.55"/>`);
          parts.push(`<line x1="${x}" y1="${y + cell / 2}" x2="${x + cell}" y2="${y + cell / 2}" stroke="${lineColor}" stroke-dasharray="3,3" stroke-opacity="0.55"/>`);
          if (kind === 'mi') {
            parts.push(`<line x1="${x}" y1="${y}" x2="${x + cell}" y2="${y + cell}" stroke="${lineColor}" stroke-dasharray="3,3" stroke-opacity="0.45"/>`);
            parts.push(`<line x1="${x + cell}" y1="${y}" x2="${x}" y2="${y + cell}" stroke="${lineColor}" stroke-dasharray="3,3" stroke-opacity="0.45"/>`);
          }
          const ch = charList[r * cols + c];
          if (ch) {
            parts.push(`<text x="${x + cell / 2}" y="${y + cell * 0.72}" text-anchor="middle" font-size="40" font-family="KaiTi, STKaiti, serif" fill="#1e293b" fill-opacity="0.28">${escapeHtml(ch)}</text>`);
          }
        }
      }
    } else if (kind === 'grid') {
      const step = 24;
      for (let x = pad; x <= W - pad; x += step) {
        parts.push(`<line x1="${x}" y1="${pad}" x2="${x}" y2="${H - pad}" stroke="${lineColor}" stroke-opacity="0.35"/>`);
      }
      for (let y = pad; y <= H - pad; y += step) {
        parts.push(`<line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${lineColor}" stroke-opacity="0.35"/>`);
      }
    } else if (kind === 'dot') {
      const step = 24;
      for (let x = pad; x <= W - pad; x += step) {
        for (let y = pad; y <= H - pad; y += step) {
          parts.push(`<circle cx="${x}" cy="${y}" r="1.4" fill="${lineColor}" fill-opacity="0.55"/>`);
        }
      }
    } else if (kind === 'staff') {
      for (let s = 0; s < Math.max(4, Math.floor(rows / 1.5)); s++) {
        const y0 = pad + 20 + s * 86;
        for (let l = 0; l < 5; l++) {
          parts.push(`<line x1="${pad}" y1="${y0 + l * 10}" x2="${W - pad}" y2="${y0 + l * 10}" stroke="#334155" stroke-width="1"/>`);
        }
      }
    }
    parts.push('</svg>');
    return parts.join('');
  }, [kind, chars, cols, rows, lineColor]);

  const printSvg = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!doctype html><title>打印模板</title><style>@page{margin:8mm}body{margin:0;display:flex;justify-content:center}svg{max-width:100%;height:auto}</style>${svgStr}`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {([
          ['tian', '田字格字帖'],
          ['mi', '米字格字帖'],
          ['grid', '方格纸'],
          ['dot', '点阵纸'],
          ['staff', '五线谱纸']
        ] as const).map(([k, l]) => (
          <button key={k} className={`bz-btn bz-btn--sm ${kind === k ? 'bz-btn--primary' : ''}`} onClick={() => setKind(k)}>{l}</button>
        ))}
        <label className="tb-chk">列 <input className="bz-input" style={{ width: 58 }} type="number" min={4} max={16} value={cols} onChange={(e) => setCols(Number(e.target.value))} /></label>
        <label className="tb-chk">行 <input className="bz-input" style={{ width: 58 }} type="number" min={4} max={16} value={rows} onChange={(e) => setRows(Number(e.target.value))} /></label>
        <input type="color" value={lineColor} onChange={(e) => setLineColor(e.target.value)} />
        <button className="bz-btn bz-btn--sm" onClick={() => downloadText(svgStr, `${kind}-paper.svg`, 'image/svg+xml')}>下载 SVG</button>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={printSvg}>打印 / 存 PDF</button>
      </div>
      {(kind === 'tian' || kind === 'mi') && (
        <input className="bz-input" value={chars} onChange={(e) => setChars(e.target.value)} placeholder="输入要描红练习的汉字…" />
      )}
      <div className="tb-box" style={{ background: '#f8fafc', padding: 12, overflow: 'auto', maxHeight: 440 }}>
        <div dangerouslySetInnerHTML={{ __html: svgStr }} />
      </div>
    </div>
  );
}

/* ============================================================
   7. ASCII 字符画生成 (ascii-art)
   ============================================================ */
const RAMP = '@%#*+=-:. ';

function canvasToAscii(canvas: HTMLCanvasElement, invert: boolean): string {
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const chars = invert ? RAMP.split('').reverse().join('') : RAMP;
  const lines: string[] = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const idx = Math.min(chars.length - 1, Math.floor((gray / 255) * (chars.length - 1)));
      row += chars[idx];
    }
    lines.push(row);
  }
  return lines.join('\n');
}

function AsciiArtTool() {
  const [text, setText] = useState('BOZHOU');
  const [cols, setCols] = useState(64);
  const [invert, setInvert] = useState(true);
  const [art, setArt] = useState('');

  const renderFromText = () => {
    const c = document.createElement('canvas');
    const w = Math.min(120, Math.max(24, cols));
    const h = Math.max(12, Math.round(w * 0.28));
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.round(h * 0.78)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text || 'BOZHOU', w / 2, h / 2 + 1);
    setArt(canvasToAscii(c, invert));
  };

  const handleImage = async (file?: File) => {
    if (!file) return;
    const img = await loadImageFromFile(file);
    const w = Math.min(120, Math.max(24, cols));
    const h = Math.max(10, Math.round((img.height / img.width) * w * 0.5));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);
    setArt(canvasToAscii(c, invert));
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input className="bz-input" style={{ maxWidth: 200 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="输入文字" />
        <label className="tb-chk">宽度 <input type="range" min={28} max={110} value={cols} onChange={(e) => setCols(Number(e.target.value))} /> {cols}</label>
        <label className="tb-chk"><input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} /> 暗底亮字</label>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={renderFromText}>文字转字符画</button>
        <label className="bz-btn bz-btn--sm" style={{ cursor: 'pointer' }}>
          上传图片转字符画
          <input type="file" accept="image/*" hidden onChange={(e) => handleImage(e.target.files?.[0])} />
        </label>
        {art && <button className="bz-btn bz-btn--sm" onClick={() => copyText(art)}>复制结果</button>}
      </div>
      <pre className="tb-pre bz-mono" style={{ fontSize: 10, lineHeight: 1.05, overflowX: 'auto' }}>{art || '点击“文字转字符画”或上传图片生成 ASCII 字符画'}</pre>
    </div>
  );
}

/* ============================================================
   8. 文件批量重命名脚本生成 (renamer)
   ============================================================ */
function RenamerTool() {
  const [files, setFiles] = useState<string[]>(['IMG_001.jpg', 'IMG_002.jpg', 'IMG_003.jpg', 'note_draft.md']);
  const [prefix, setPrefix] = useState('bozhou_');
  const [suffix, setSuffix] = useState('');
  const [findStr, setFindStr] = useState('IMG_');
  const [replaceStr, setReplaceStr] = useState('photo_');
  const [addNum, setAddNum] = useState(true);
  const [shell, setShell] = useState<'ps' | 'bash'>('ps');

  const pairs = useMemo(() => {
    return files.map((name, i) => {
      const dot = name.lastIndexOf('.');
      const stem = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      let nextStem = findStr ? stem.split(findStr).join(replaceStr) : stem;
      nextStem = `${prefix}${nextStem}${suffix}${addNum ? '_' + String(i + 1).padStart(3, '0') : ''}`;
      return { oldName: name, newName: nextStem + ext };
    });
  }, [files, prefix, suffix, findStr, replaceStr, addNum]);

  const script = useMemo(() => {
    if (shell === 'ps') {
      return pairs.map((p) => `Rename-Item -LiteralPath '${p.oldName.replace(/'/g, "''")}' -NewName '${p.newName.replace(/'/g, "''")}'`).join('\n');
    }
    return pairs.map((p) => `mv -- "${p.oldName}" "${p.newName}"`).join('\n');
  }, [pairs, shell]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <label className="bz-btn bz-btn--sm" style={{ cursor: 'pointer' }}>
          选择多个本地文件读取文件名
          <input
            type="file"
            multiple
            hidden
            onChange={(e) => {
              const list = Array.from(e.target.files || []).map((f) => f.name);
              if (list.length) setFiles(list);
            }}
          />
        </label>
        <input className="bz-input" style={{ maxWidth: 130 }} value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="前缀" />
        <input className="bz-input" style={{ maxWidth: 130 }} value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder="后缀" />
        <input className="bz-input" style={{ maxWidth: 130 }} value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="查找文本" />
        <input className="bz-input" style={{ maxWidth: 130 }} value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} placeholder="替换为" />
        <label className="tb-chk"><input type="checkbox" checked={addNum} onChange={(e) => setAddNum(e.target.checked)} /> 追加序号</label>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd"><span>改名预览 ({pairs.length} 个文件)</span></div>
        <div className="tb-list bz-mono">
          {pairs.map((p, i) => (
            <div key={i} className="tb-kv">
              <span className="tb-muted">{p.oldName}</span>
              <span>→</span>
              <span style={{ color: 'var(--bz-jade)' }}>{p.newName}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd">
          <span>批量执行脚本</span>
          <div className="tb-row">
            <button className={`bz-btn bz-btn--sm ${shell === 'ps' ? 'bz-btn--primary' : ''}`} onClick={() => setShell('ps')}>PowerShell</button>
            <button className={`bz-btn bz-btn--sm ${shell === 'bash' ? 'bz-btn--primary' : ''}`} onClick={() => setShell('bash')}>Bash</button>
            <button className="bz-btn bz-btn--sm" onClick={() => copyText(script)}>复制脚本</button>
          </div>
        </div>
        <pre className="tb-pre bz-mono">{script}</pre>
      </div>
    </div>
  );
}

/* ============================================================
   9. 本地 PDF 工具箱 (pdf-tools) — pdf-lib 纯离线
   ============================================================ */
function parsePageRanges(spec: string, maxPage: number): number[] {
  const out: number[] = [];
  for (const seg of spec.split(',')) {
    const s = seg.trim();
    if (!s) continue;
    if (s.includes('-')) {
      const [a, b] = s.split('-').map(Number);
      if (Number.isInteger(a) && Number.isInteger(b)) {
        for (let i = Math.max(1, a); i <= Math.min(maxPage, b); i++) out.push(i - 1);
      }
    } else {
      const n = Number(s);
      if (Number.isInteger(n) && n >= 1 && n <= maxPage) out.push(n - 1);
    }
  }
  return out;
}

function PdfTools() {
  const [tab, setTab] = useState<'merge' | 'split' | 'img2pdf' | 'pagenum' | 'rotate'>('merge');
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [singlePdf, setSinglePdf] = useState<File | null>(null);
  const [pageSpec, setPageSpec] = useState('1-2');
  const [rotateDeg, setRotateDeg] = useState(90);
  const [imgFiles, setImgFiles] = useState<File[]>([]);

  const savePdf = async (doc: PDFDocument, filename: string) => {
    const bytes = await doc.save();
    downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), filename);
    setStatus(`已导出 ${filename}（${formatBytes(bytes.byteLength)}，共 ${doc.getPageCount()} 页）`);
  };

  const runMerge = async () => {
    try {
      setErr('');
      if (mergeFiles.length < 2) { setErr('请至少选择 2 个 PDF 文件'); return; }
      const out = await PDFDocument.create();
      for (const f of mergeFiles) {
        const src = await PDFDocument.load(await f.arrayBuffer());
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      await savePdf(out, 'merged.pdf');
    } catch (e) { setErr((e as Error).message); }
  };

  const runSplit = async () => {
    try {
      setErr('');
      if (!singlePdf) { setErr('请先选择一个 PDF 文件'); return; }
      const src = await PDFDocument.load(await singlePdf.arrayBuffer());
      const indices = parsePageRanges(pageSpec, src.getPageCount());
      if (!indices.length) { setErr(`页码范围无效（文档共 ${src.getPageCount()} 页）`); return; }
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, indices);
      pages.forEach((p) => out.addPage(p));
      await savePdf(out, `extract_${singlePdf.name}`);
    } catch (e) { setErr((e as Error).message); }
  };

  const runImg2Pdf = async () => {
    try {
      setErr('');
      if (!imgFiles.length) { setErr('请先选择一张或多张 PNG / JPG 图片'); return; }
      const out = await PDFDocument.create();
      for (const f of imgFiles) {
        const buf = await f.arrayBuffer();
        const img = f.type === 'image/png' ? await out.embedPng(buf) : await out.embedJpg(buf);
        const page = out.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      await savePdf(out, 'images-to-pdf.pdf');
    } catch (e) { setErr('仅支持标准 PNG/JPG 图片：' + (e as Error).message); }
  };

  const runPageNumbers = async () => {
    try {
      setErr('');
      if (!singlePdf) { setErr('请先选择一个 PDF 文件'); return; }
      const doc = await PDFDocument.load(await singlePdf.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const total = doc.getPageCount();
      doc.getPages().forEach((page, idx) => {
        const { width } = page.getSize();
        const label = `${idx + 1} / ${total}`;
        page.drawText(label, { x: width / 2 - 16, y: 18, size: 10, font, color: rgb(0.35, 0.4, 0.46) });
      });
      await savePdf(doc, `numbered_${singlePdf.name}`);
    } catch (e) { setErr((e as Error).message); }
  };

  const runRotate = async () => {
    try {
      setErr('');
      if (!singlePdf) { setErr('请先选择一个 PDF 文件'); return; }
      const doc = await PDFDocument.load(await singlePdf.arrayBuffer());
      doc.getPages().forEach((p) => p.setRotation(degrees((p.getRotation().angle + rotateDeg) % 360)));
      await savePdf(doc, `rotated_${singlePdf.name}`);
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {([
          ['merge', 'PDF 合并'],
          ['split', '提取 / 分割页码'],
          ['img2pdf', '图片转 PDF'],
          ['pagenum', '添加页码'],
          ['rotate', '旋转全部页面']
        ] as const).map(([k, l]) => (
          <button key={k} className={`bz-btn bz-btn--sm ${tab === k ? 'bz-btn--primary' : ''}`} onClick={() => { setTab(k); setErr(''); setStatus(''); }}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'merge' && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>选择多个 PDF 文件按顺序合并（纯本地离线处理）</span></div>
          <input type="file" accept="application/pdf" multiple className="bz-input" onChange={(e) => setMergeFiles(Array.from(e.target.files || []))} />
          {mergeFiles.length > 0 && (
            <div className="tb-list" style={{ marginTop: 10 }}>
              {mergeFiles.map((f, i) => <div key={i} className="tb-kv"><span className="bz-mono">#{i + 1} {f.name}</span><span className="tb-muted">{formatBytes(f.size)}</span></div>)}
            </div>
          )}
          <div style={{ marginTop: 10 }}>
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runMerge}>开始合并并下载</button>
          </div>
        </div>
      )}

      {tab === 'split' && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>提取指定页码（如 1-3,5,8-10）</span></div>
          <div className="tb-row tb-wrap">
            <input type="file" accept="application/pdf" className="bz-input" style={{ maxWidth: 320 }} onChange={(e) => setSinglePdf(e.target.files?.[0] || null)} />
            <input className="bz-input bz-mono" style={{ maxWidth: 180 }} value={pageSpec} onChange={(e) => setPageSpec(e.target.value)} placeholder="1-3,5" />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runSplit}>提取导出</button>
          </div>
        </div>
      )}

      {tab === 'img2pdf' && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>选择多张 PNG / JPG 图片合成为 PDF</span></div>
          <div className="tb-row tb-wrap">
            <input type="file" accept="image/png,image/jpeg" multiple className="bz-input" style={{ maxWidth: 360 }} onChange={(e) => setImgFiles(Array.from(e.target.files || []))} />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runImg2Pdf}>生成 PDF</button>
          </div>
        </div>
      )}

      {tab === 'pagenum' && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>为 PDF 每页底部居中写入页码（1 / N）</span></div>
          <div className="tb-row tb-wrap">
            <input type="file" accept="application/pdf" className="bz-input" style={{ maxWidth: 360 }} onChange={(e) => setSinglePdf(e.target.files?.[0] || null)} />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runPageNumbers}>写入页码并导出</button>
          </div>
        </div>
      )}

      {tab === 'rotate' && (
        <div className="tb-box">
          <div className="tb-box-hd"><span>批量旋转 PDF 页面</span></div>
          <div className="tb-row tb-wrap">
            <input type="file" accept="application/pdf" className="bz-input" style={{ maxWidth: 320 }} onChange={(e) => setSinglePdf(e.target.files?.[0] || null)} />
            <select className="bz-input" style={{ width: 120 }} value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value))}>
              <option value={90}>顺时针 90°</option>
              <option value={180}>旋转 180°</option>
              <option value={270}>逆时针 90°</option>
            </select>
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={runRotate}>旋转并导出</button>
          </div>
        </div>
      )}

      {err && <div className="tb-err">{err}</div>}
      {status && <div className="bz-tag bz-tag--jade" style={{ alignSelf: 'flex-start' }}>{status}</div>}
    </div>
  );
}

export default function TextDocToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'markdown': return <MarkdownTool />;
    case 'wordcount': return <WordCountTool />;
    case 'subtitle': return <SubtitleTool />;
    case 'teleprompter': return <TeleprompterTool />;
    case 'danmu': return <DanmuTool />;
    case 'gridpaper': return <GridPaperTool />;
    case 'ascii-art': return <AsciiArtTool />;
    case 'renamer': return <RenamerTool />;
    case 'pdf-tools': return <PdfTools />;
    default: return <MarkdownTool />;
  }
}
