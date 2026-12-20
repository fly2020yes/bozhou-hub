import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { copyText, downloadBlob, downloadDataUrl, downloadText, formatBytes, loadImageFromDataUrl, loadImageFromFile } from '../helpers';

/* ============================================================
   1. 颜色转换 & WCAG 对比度 (color)
   ============================================================ */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function rgbToCmyk(r: number, g: number, b: number): [number, number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return [0, 0, 0, 100];
  return [
    Math.round(((1 - rn - k) / (1 - k)) * 100),
    Math.round(((1 - gn - k) / (1 - k)) * 100),
    Math.round(((1 - bn - k) / (1 - k)) * 100),
    Math.round(k * 100)
  ];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function ColorTool() {
  const [hex, setHex] = useState('#56b8ad');
  const [bgHex, setBgHex] = useState('#0b111a');

  const info = useMemo(() => {
    const rgb = hexToRgb(hex);
    const hsl = rgbToHsl(...rgb);
    const cmyk = rgbToCmyk(...rgb);
    const l1 = relLuminance(rgb);
    const l2 = relLuminance(hexToRgb(bgHex));
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return {
      hex: hex.toUpperCase(),
      rgbStr: `rgb(${rgb.join(', ')})`,
      hslStr: `hsl(${hsl[0]}deg, ${hsl[1]}%, ${hsl[2]}%)`,
      cmykStr: `cmyk(${cmyk.join('%, ')}%)`,
      ratio: Number(ratio.toFixed(2))
    };
  }, [hex, bgHex]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <label className="tb-chk">主色 <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} /></label>
        <input className="bz-input bz-mono" style={{ width: 120 }} value={hex} onChange={(e) => setHex(e.target.value)} />
        <label className="tb-chk">背景色（测对比度） <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} /></label>
        <input className="bz-input bz-mono" style={{ width: 120 }} value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
      </div>
      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-list">
            {[
              ['HEX', info.hex],
              ['RGB', info.rgbStr],
              ['HSL', info.hslStr],
              ['CMYK', info.cmykStr]
            ].map(([k, v]) => (
              <div key={k} className="tb-kv">
                <span className="tb-muted" style={{ minWidth: 56 }}>{k}</span>
                <span className="bz-mono" style={{ flex: 1 }}>{v}</span>
                <button className="bz-btn bz-btn--sm" onClick={() => copyText(v)}>复制</button>
              </div>
            ))}
          </div>
        </div>
        <div className="tb-box" style={{ background: bgHex, color: hex, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>泊舟配色对比预览 Aa Bb 123</div>
          <div style={{ fontSize: 13 }}>WCAG 对比度：{info.ratio}:1 · {info.ratio >= 7 ? 'AAA 优秀' : info.ratio >= 4.5 ? 'AA 通过' : info.ratio >= 3 ? 'AA 大字通过' : '对比度不足'}</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   2. 二维码 & Code128 条形码生成 (qrcode)
   ============================================================ */
// Code128B encoding table (values 0..106)
const C128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112'
];

function buildCode128Svg(text: string): string {
  const clean = text.replace(/[^\x20-\x7e]/g, '') || 'BOZHOU-2026';
  const codes: number[] = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < clean.length; i++) {
    const v = clean.charCodeAt(i) - 32;
    codes.push(v);
    checksum += v * (i + 1);
  }
  codes.push(checksum % 103, 106); // Checksum + Stop
  const bits = codes.map((c) => C128_PATTERNS[c]).join('');
  let x = 16;
  const bars: string[] = [];
  for (let i = 0; i < bits.length; i++) {
    const w = Number(bits[i]) * 2;
    if (i % 2 === 0) bars.push(`<rect x="${x}" y="12" width="${w}" height="74" fill="#0b111a"/>`);
    x += w;
  }
  const totalW = x + 16;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 112" width="${totalW}" height="112"><rect width="${totalW}" height="112" rx="6" fill="#ffffff"/>${bars.join('')}<text x="${totalW / 2}" y="103" text-anchor="middle" font-family="monospace" font-size="13" fill="#0b111a">${clean}</text></svg>`;
}

function QrCodeTool() {
  const [content, setContent] = useState('https://github.com/fly2020yes/bozhou-hub');
  const [fg, setFg] = useState('#0b111a');
  const [bg, setBg] = useState('#ffffff');
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrPng, setQrPng] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [barText, setBarText] = useState('BOZHOU-2026');

  useEffect(() => {
    let active = true;
    const text = content || ' ';
    QRCode.toDataURL(text, { width: 280, margin: 2, errorCorrectionLevel: ecc, color: { dark: fg, light: bg } })
      .then((url) => active && setQrPng(url))
      .catch(() => {});
    QRCode.toString(text, { type: 'svg', margin: 2, errorCorrectionLevel: ecc, color: { dark: fg, light: bg } })
      .then((svg) => active && setQrSvg(svg))
      .catch(() => {});
    return () => { active = false; };
  }, [content, fg, bg, ecc]);

  const barcodeSvg = useMemo(() => buildCode128Svg(barText), [barText]);

  return (
    <div className="tb-grid-2">
      <div className="tb-box">
        <div className="tb-box-hd"><span>二维码生成 (PNG / SVG)</span></div>
        <textarea className="bz-input tb-ta" rows={3} value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="tb-row tb-wrap" style={{ marginTop: 8 }}>
          <label className="tb-chk">前景 <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /></label>
          <label className="tb-chk">背景 <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /></label>
          <select className="bz-input" style={{ width: 92 }} value={ecc} onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')}>
            <option value="L">容错 L</option>
            <option value="M">容错 M</option>
            <option value="Q">容错 Q</option>
            <option value="H">容错 H</option>
          </select>
          {qrPng && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => downloadDataUrl(qrPng, 'qrcode.png')}>下载 PNG</button>}
          {qrSvg && <button className="bz-btn bz-btn--sm" onClick={() => downloadText(qrSvg, 'qrcode.svg', 'image/svg+xml')}>下载 SVG</button>}
        </div>
        {qrPng && <div style={{ marginTop: 12, textAlign: 'center' }}><img src={qrPng} alt="QR" style={{ maxWidth: 220, borderRadius: 8 }} /></div>}
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>Code128 条形码生成</span></div>
        <div className="tb-row">
          <input className="bz-input bz-mono" value={barText} onChange={(e) => setBarText(e.target.value)} placeholder="仅限 ASCII 字符" />
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => downloadText(barcodeSvg, 'barcode.svg', 'image/svg+xml')}>下载 SVG</button>
        </div>
        <div style={{ marginTop: 16, overflowX: 'auto', textAlign: 'center' }} dangerouslySetInnerHTML={{ __html: barcodeSvg }} />
      </div>
    </div>
  );
}

/* ============================================================
   3. 图片压缩 & 格式转换 (img-convert)
   ============================================================ */
function ImgConvertTool() {
  const [srcFile, setSrcFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState('');

  const process = async (file: File, fmt = format, q = quality, maxW = maxWidth) => {
    const img = await loadImageFromFile(file);
    const ratio = img.width > maxW ? maxW / img.width : 1;
    const w = Math.max(1, Math.round(img.width * ratio));
    const h = Math.max(1, Math.round(img.height * ratio));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    if (fmt === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, fmt, q));
    if (blob) {
      setOutBlob(blob);
      setPreview(URL.createObjectURL(blob));
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input
          type="file"
          accept="image/*"
          className="bz-input"
          style={{ maxWidth: 280 }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) { setSrcFile(f); process(f); }
          }}
        />
        <select className="bz-input" style={{ width: 118 }} value={format} onChange={(e) => setFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')}>
          <option value="image/webp">WebP</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/png">PNG</option>
        </select>
        <label className="tb-chk">质量 <input type="range" min={0.1} max={1} step={0.02} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /> {Math.round(quality * 100)}%</label>
        <label className="tb-chk">最大宽 <input className="bz-input" style={{ width: 84 }} type="number" value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))} /></label>
        {srcFile && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => process(srcFile)}>重新处理</button>}
        {outBlob && (
          <button
            className="bz-btn bz-btn--sm"
            onClick={() => downloadBlob(outBlob, `compressed.${format.split('/')[1]}`)}
          >
            下载 ({formatBytes(outBlob.size)})
          </button>
        )}
      </div>
      {srcFile && outBlob && (
        <div className="tb-stat-row">
          <div className="tb-stat"><small>原图体积</small><strong className="bz-mono">{formatBytes(srcFile.size)}</strong></div>
          <div className="tb-stat"><small>处理后体积</small><strong className="bz-mono">{formatBytes(outBlob.size)}</strong></div>
          <div className="tb-stat">
            <small>压缩率</small>
            <strong className="bz-mono">{((1 - outBlob.size / Math.max(1, srcFile.size)) * 100).toFixed(1)}%</strong>
          </div>
        </div>
      )}
      {preview && <div className="tb-box" style={{ textAlign: 'center' }}><img src={preview} alt="preview" style={{ maxWidth: '100%', maxHeight: 340, borderRadius: 8 }} /></div>}
    </div>
  );
}

/* ============================================================
   4. 图片 Base64 & 信息/主色板提取 (img-base64)
   ============================================================ */
function ImgBase64Tool() {
  const [dataUrl, setDataUrl] = useState('');
  const [meta, setMeta] = useState<{ w: number; h: number; size: number; type: string; colors: string[] } | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const url = String(reader.result || '');
      setDataUrl(url);
      const img = await loadImageFromDataUrl(url);
      // Sample palette on small canvas
      const c = document.createElement('canvas');
      c.width = 24; c.height = 24;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      const buckets = new Map<string, number>();
      for (let i = 0; i < d.length; i += 4) {
        const r = Math.round(d[i] / 32) * 32;
        const g = Math.round(d[i + 1] / 32) * 32;
        const b = Math.round(d[i + 2] / 32) * 32;
        const k = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
        buckets.set(k, (buckets.get(k) || 0) + 1);
      }
      const colors = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
      setMeta({ w: img.width, h: img.height, size: file.size, type: file.type, colors });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input type="file" accept="image/*" className="bz-input" style={{ maxWidth: 320 }} onChange={(e) => handleFile(e.target.files?.[0])} />
        {dataUrl && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => copyText(dataUrl)}>复制 DataURL</button>}
        {dataUrl && <button className="bz-btn bz-btn--sm" onClick={() => copyText(`<img src="${dataUrl}" alt="" />`)}>复制 IMG 标签</button>}
      </div>
      {meta && (
        <div className="tb-row tb-wrap">
          <span className="bz-tag bz-tag--jade">{meta.w} × {meta.h}px</span>
          <span className="bz-tag">{meta.type}</span>
          <span className="bz-tag">{formatBytes(meta.size)}</span>
          {meta.colors.map((c) => (
            <button key={c} className="bz-btn bz-btn--sm" onClick={() => copyText(c)} style={{ gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: c, display: 'inline-block' }} />
              <span className="bz-mono">{c}</span>
            </button>
          ))}
        </div>
      )}
      <div className="tb-grid-2">
        <textarea
          className="bz-input tb-ta bz-mono"
          rows={9}
          value={dataUrl}
          onChange={(e) => setDataUrl(e.target.value)}
          placeholder="选择图片生成 Base64，或直接粘贴 data:image/... 预览图片"
        />
        <div className="tb-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
          {dataUrl.startsWith('data:image') ? <img src={dataUrl} alt="base64" style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 8 }} /> : <span className="tb-muted">图片预览区</span>}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   5. 图片平铺防盗水印 (watermark)
   ============================================================ */
function WatermarkTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState('仅供办理业务使用 · 泊舟水印');
  const [opacity, setOpacity] = useState(0.24);
  const [size, setSize] = useState(26);
  const [angle, setAngle] = useState(-28);
  const [gap, setGap] = useState(190);
  const [color, setColor] = useState('#ffffff');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    const diag = Math.hypot(c.width, c.height);
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    for (let y = -diag; y < diag; y += gap) {
      for (let x = -diag; x < diag; x += gap * 1.8) {
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  }, [img, text, opacity, size, angle, gap, color]);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <input type="file" accept="image/*" className="bz-input" style={{ maxWidth: 250 }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await loadImageFromFile(f)); }} />
        <input className="bz-input" style={{ maxWidth: 240 }} value={text} onChange={(e) => setText(e.target.value)} />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <label className="tb-chk">透明 <input type="range" min={0.05} max={0.8} step={0.02} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} /></label>
        <label className="tb-chk">字号 <input type="range" min={12} max={72} value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
        <label className="tb-chk">角度 <input type="range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} /></label>
        <label className="tb-chk">间距 <input type="range" min={80} max={360} value={gap} onChange={(e) => setGap(Number(e.target.value))} /></label>
        {img && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'watermarked.png')}>导出 PNG</button>}
      </div>
      <div className="tb-box" style={{ textAlign: 'center', minHeight: 220 }}>
        {img ? <canvas ref={canvasRef} style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 8 }} /> : <span className="tb-muted">上传图片后实时预览全图平铺水印，全程离线不上传</span>}
      </div>
    </div>
  );
}

/* ============================================================
   6. 拼图 / 九宫格切图 / 证件照排版 (img-studio)
   ============================================================ */
function ImgStudioTool() {
  const [tab, setTab] = useState<'stitch' | 'slice' | 'idphoto'>('stitch');
  const [dir, setDir] = useState<'vertical' | 'horizontal'>('vertical');
  const [stitchUrl, setStitchUrl] = useState('');
  const [sliceRows, setSliceRows] = useState(3);
  const [sliceCols, setSliceCols] = useState(3);
  const [slices, setSlices] = useState<string[]>([]);
  const [idSize, setIdSize] = useState<'1in' | '2in'>('1in');
  const [idSheetUrl, setIdSheetUrl] = useState('');

  const handleStitch = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const imgs = await Promise.all(Array.from(files).map(loadImageFromFile));
    const c = document.createElement('canvas');
    if (dir === 'vertical') {
      const w = Math.max(...imgs.map((i) => i.width));
      const h = imgs.reduce((s, i) => s + Math.round((i.height * w) / i.width), 0);
      c.width = w; c.height = h;
      const ctx = c.getContext('2d')!;
      let y = 0;
      for (const im of imgs) {
        const rh = Math.round((im.height * w) / im.width);
        ctx.drawImage(im, 0, y, w, rh);
        y += rh;
      }
    } else {
      const h = Math.max(...imgs.map((i) => i.height));
      const w = imgs.reduce((s, i) => s + Math.round((i.width * h) / i.height), 0);
      c.width = w; c.height = h;
      const ctx = c.getContext('2d')!;
      let x = 0;
      for (const im of imgs) {
        const rw = Math.round((im.width * h) / im.height);
        ctx.drawImage(im, x, 0, rw, h);
        x += rw;
      }
    }
    setStitchUrl(c.toDataURL('image/png'));
  };

  const handleSlice = async (file?: File) => {
    if (!file) return;
    const img = await loadImageFromFile(file);
    const sw = Math.floor(img.width / sliceCols);
    const sh = Math.floor(img.height / sliceRows);
    const out: string[] = [];
    for (let r = 0; r < sliceRows; r++) {
      for (let col = 0; col < sliceCols; col++) {
        const c = document.createElement('canvas');
        c.width = sw; c.height = sh;
        c.getContext('2d')!.drawImage(img, col * sw, r * sh, sw, sh, 0, 0, sw, sh);
        out.push(c.toDataURL('image/png'));
      }
    }
    setSlices(out);
  };

  const handleIdPhoto = async (file?: File) => {
    if (!file) return;
    const img = await loadImageFromFile(file);
    // 6-inch photo paper at 300 DPI: 1800 x 1200 px
    const sheetW = 1800, sheetH = 1200;
    const pw = idSize === '1in' ? 295 : 413;
    const ph = idSize === '1in' ? 413 : 579;
    const cols = idSize === '1in' ? 5 : 4;
    const rows = 2;
    const c = document.createElement('canvas');
    c.width = sheetW; c.height = sheetH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);
    const gapX = Math.floor((sheetW - cols * pw) / (cols + 1));
    const gapY = Math.floor((sheetH - rows * ph) / (rows + 1));
    // Center crop image to target aspect ratio
    const targetRatio = pw / ph;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (img.width / img.height > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = gapX + col * (pw + gapX);
        const y = gapY + r * (ph + gapY);
        ctx.drawImage(img, sx, sy, sw, sh, x, y, pw, ph);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, pw, ph);
      }
    }
    setIdSheetUrl(c.toDataURL('image/jpeg', 0.95));
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className={`bz-btn bz-btn--sm ${tab === 'stitch' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('stitch')}>多图拼接长图</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'slice' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('slice')}>九宫格 / 网格切图</button>
        <button className={`bz-btn bz-btn--sm ${tab === 'idphoto' ? 'bz-btn--primary' : ''}`} onClick={() => setTab('idphoto')}>证件照 6 寸冲印排版</button>
      </div>

      {tab === 'stitch' && (
        <div className="tb-box">
          <div className="tb-row tb-wrap">
            <select className="bz-input" style={{ width: 130 }} value={dir} onChange={(e) => setDir(e.target.value as 'vertical' | 'horizontal')}>
              <option value="vertical">纵向长图</option>
              <option value="horizontal">横向拼接</option>
            </select>
            <input type="file" accept="image/*" multiple className="bz-input" style={{ maxWidth: 300 }} onChange={(e) => handleStitch(e.target.files)} />
            {stitchUrl && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => downloadDataUrl(stitchUrl, 'stitched.png')}>下载拼图</button>}
          </div>
          {stitchUrl && <div style={{ marginTop: 12, textAlign: 'center' }}><img src={stitchUrl} alt="stitch" style={{ maxWidth: '100%', maxHeight: 380, borderRadius: 8 }} /></div>}
        </div>
      )}

      {tab === 'slice' && (
        <div className="tb-box">
          <div className="tb-row tb-wrap">
            <label className="tb-chk">行 <input className="bz-input" style={{ width: 60 }} type="number" min={1} max={6} value={sliceRows} onChange={(e) => setSliceRows(Number(e.target.value))} /></label>
            <label className="tb-chk">列 <input className="bz-input" style={{ width: 60 }} type="number" min={1} max={6} value={sliceCols} onChange={(e) => setSliceCols(Number(e.target.value))} /></label>
            <input type="file" accept="image/*" className="bz-input" style={{ maxWidth: 280 }} onChange={(e) => handleSlice(e.target.files?.[0])} />
          </div>
          {slices.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${sliceCols}, minmax(0, 1fr))`, gap: 8, marginTop: 12 }}>
              {slices.map((s, i) => (
                <a key={i} href={s} download={`slice_${i + 1}.png`} title="点击下载单张">
                  <img src={s} alt={`slice-${i}`} style={{ width: '100%', display: 'block', borderRadius: 6 }} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'idphoto' && (
        <div className="tb-box">
          <div className="tb-row tb-wrap">
            <select className="bz-input" style={{ width: 170 }} value={idSize} onChange={(e) => setIdSize(e.target.value as '1in' | '2in')}>
              <option value="1in">一寸照 (10张/6寸)</option>
              <option value="2in">二寸照 (8张/6寸)</option>
            </select>
            <input type="file" accept="image/*" className="bz-input" style={{ maxWidth: 280 }} onChange={(e) => handleIdPhoto(e.target.files?.[0])} />
            {idSheetUrl && <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => downloadDataUrl(idSheetUrl, `idphoto-6in-${idSize}.jpg`)}>下载 300DPI 排版图</button>}
          </div>
          {idSheetUrl && <div style={{ marginTop: 12, textAlign: 'center' }}><img src={idSheetUrl} alt="id-sheet" style={{ maxWidth: '100%', maxHeight: 380, borderRadius: 8 }} /></div>}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   7. Favicon / AppIcon / 占位图 / Email 图 (icon-gen)
   ============================================================ */
function IconGenTool() {
  const [iconImg, setIconImg] = useState<HTMLImageElement | null>(null);
  const [phW, setPhW] = useState(800);
  const [phH, setPhH] = useState(450);
  const [phBg, setPhBg] = useState('#182536');
  const [phFg, setPhFg] = useState('#56b8ad');
  const [phText, setPhText] = useState('800 × 450');
  const [email, setEmail] = useState('studio@bozhou.dev');

  const exportIcon = (size: number) => {
    if (!iconImg) return;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    c.getContext('2d')!.drawImage(iconImg, 0, 0, size, size);
    downloadDataUrl(c.toDataURL('image/png'), `icon-${size}x${size}.png`);
  };

  const exportPlaceholder = () => {
    const c = document.createElement('canvas');
    c.width = phW; c.height = phH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = phBg;
    ctx.fillRect(0, 0, phW, phH);
    ctx.fillStyle = phFg;
    ctx.font = `600 ${Math.max(16, Math.round(Math.min(phW, phH) * 0.12))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(phText || `${phW} × ${phH}`, phW / 2, phH / 2);
    downloadDataUrl(c.toDataURL('image/png'), `placeholder-${phW}x${phH}.png`);
  };

  const exportEmailImg = () => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    ctx.font = '600 18px monospace';
    const w = Math.ceil(ctx.measureText(email).width) + 28;
    c.width = w; c.height = 40;
    ctx.fillStyle = '#0f1722';
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#56b8ad';
    ctx.font = '600 18px monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(email, 14, 20);
    downloadDataUrl(c.toDataURL('image/png'), 'email.png');
  };

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>Favicon &amp; App Icon 多尺寸生成</span></div>
        <div className="tb-row tb-wrap">
          <input type="file" accept="image/*" className="bz-input" style={{ maxWidth: 280 }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) setIconImg(await loadImageFromFile(f)); }} />
          {iconImg && [16, 32, 48, 64, 180, 192, 512].map((sz) => (
            <button key={sz} className="bz-btn bz-btn--sm" onClick={() => exportIcon(sz)}>{sz}×{sz}</button>
          ))}
        </div>
      </div>

      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-box-hd"><span>自定义占位图生成</span></div>
          <div className="tb-row tb-wrap">
            <input className="bz-input" style={{ width: 82 }} type="number" value={phW} onChange={(e) => setPhW(Number(e.target.value))} />
            <span>×</span>
            <input className="bz-input" style={{ width: 82 }} type="number" value={phH} onChange={(e) => setPhH(Number(e.target.value))} />
            <input type="color" value={phBg} onChange={(e) => setPhBg(e.target.value)} />
            <input type="color" value={phFg} onChange={(e) => setPhFg(e.target.value)} />
          </div>
          <div className="tb-row" style={{ marginTop: 8 }}>
            <input className="bz-input" value={phText} onChange={(e) => setPhText(e.target.value)} />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={exportPlaceholder}>下载 PNG</button>
          </div>
        </div>

        <div className="tb-box">
          <div className="tb-box-hd"><span>防爬虫 Email 转图片</span></div>
          <div className="tb-row">
            <input className="bz-input bz-mono" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={exportEmailImg}>导出图片</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   8. 电子签名生成 (signature)
   ============================================================ */
function SignatureTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState('#dce4ee');
  const [width, setWidth] = useState(3);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height
    };
  };

  const clear = () => {
    const c = canvasRef.current;
    if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <label className="tb-chk">笔色 <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
        <label className="tb-chk">粗细 <input type="range" min={1} max={12} value={width} onChange={(e) => setWidth(Number(e.target.value))} /> {width}px</label>
        <button className="bz-btn bz-btn--sm" onClick={() => setColor('#0b111a')}>墨黑签字</button>
        <button className="bz-btn bz-btn--sm" onClick={clear}>清空重签</button>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'signature.png')}>
          导出透明 PNG
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={820}
        height={280}
        className="tb-canvas"
        onPointerDown={(e) => {
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const ctx = e.currentTarget.getContext('2d')!;
          const p = pos(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext('2d')!;
          const p = pos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => { drawing.current = false; }}
      />
    </div>
  );
}

/* ============================================================
   9. 在线白板画板 (whiteboard)
   ============================================================ */
function WhiteboardTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<'pen' | 'line' | 'rect' | 'circle' | 'eraser'>('pen');
  const [color, setColor] = useState('#56b8ad');
  const [size, setSize] = useState(3);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const snapRef = useRef<ImageData | null>(null);

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const ctx = c.getContext('2d')!;
    const p = getPt(e);
    startRef.current = p;
    snapRef.current = ctx.getImageData(0, 0, c.width, c.height);
    c.setPointerCapture(e.pointerId);
    if (tool === 'pen' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    }
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!startRef.current) return;
    const c = e.currentTarget;
    const ctx = c.getContext('2d')!;
    const p = getPt(e);
    ctx.strokeStyle = tool === 'eraser' ? '#0f1722' : color;
    ctx.lineWidth = tool === 'eraser' ? size * 4 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'pen' || tool === 'eraser') {
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else if (snapRef.current) {
      ctx.putImageData(snapRef.current, 0, 0);
      const s = startRef.current;
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(s.x, s.y); ctx.lineTo(p.x, p.y);
      } else if (tool === 'rect') {
        ctx.rect(s.x, s.y, p.x - s.x, p.y - s.y);
      } else if (tool === 'circle') {
        ctx.arc(s.x, s.y, Math.hypot(p.x - s.x, p.y - s.y), 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  };

  const clear = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f1722';
    ctx.fillRect(0, 0, c.width, c.height);
  };

  useEffect(clear, []);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {([
          ['pen', '画笔'],
          ['line', '直线'],
          ['rect', '矩形'],
          ['circle', '圆形'],
          ['eraser', '橡皮']
        ] as const).map(([k, l]) => (
          <button key={k} className={`bz-btn bz-btn--sm ${tool === k ? 'bz-btn--primary' : ''}`} onClick={() => setTool(k)}>{l}</button>
        ))}
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <label className="tb-chk">粗细 <input type="range" min={1} max={18} value={size} onChange={(e) => setSize(Number(e.target.value))} /></label>
        <button className="bz-btn bz-btn--sm" onClick={clear}>清空白板</button>
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/png'), 'whiteboard.png')}>保存 PNG</button>
      </div>
      <canvas
        ref={canvasRef}
        width={900}
        height={420}
        className="tb-canvas"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => { startRef.current = null; }}
      />
    </div>
  );
}

export default function ImageDesignToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'color': return <ColorTool />;
    case 'qrcode': return <QrCodeTool />;
    case 'img-convert': return <ImgConvertTool />;
    case 'img-base64': return <ImgBase64Tool />;
    case 'watermark': return <WatermarkTool />;
    case 'img-studio': return <ImgStudioTool />;
    case 'icon-gen': return <IconGenTool />;
    case 'signature': return <SignatureTool />;
    case 'whiteboard': return <WhiteboardTool />;
    default: return <ColorTool />;
  }
}
