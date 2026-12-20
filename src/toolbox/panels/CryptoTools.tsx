import { useMemo, useRef, useState } from 'react';
import { copyText, formatBytes } from '../helpers';

/* ============================================================
   Pure-JS MD5 & CRC32 for local hashing (no server needed)
   ============================================================ */
function crc32Bytes(data: Uint8Array): string {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let k = 0; k < 8; k++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function md5Bytes(input: Uint8Array): string {
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  const bitLen = input.length * 8;
  const padLen = ((56 - ((input.length + 1) % 64)) + 64) % 64;
  const msg = new Uint8Array(input.length + 1 + padLen + 8);
  msg.set(input);
  msg[input.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, bitLen >>> 0, true);
  dv.setUint32(msg.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < msg.length; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(offset + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F = 0, g = 0;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  const out = new Uint8Array(16);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(0, a0, true);
  outDv.setUint32(4, b0, true);
  outDv.setUint32(8, c0, true);
  outDv.setUint32(12, d0, true);
  return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function digestHex(algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', data: Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest(algo, data as unknown as BufferSource);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ============================================================
   1. 文字编解码 & AES-GCM 加密 (encdec)
   ============================================================ */
function b64EncodeUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function b64DecodeUtf8(b64: string): string {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function aesEncrypt(plain: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)));
  const combined = new Uint8Array(salt.length + iv.length + cipher.length);
  combined.set(salt, 0);
  combined.set(iv, 16);
  combined.set(cipher, 28);
  let bin = '';
  combined.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

async function aesDecrypt(b64: string, password: string): Promise<string> {
  const bin = atob(b64.trim());
  const combined = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const salt = combined.slice(0, 16);
  const iv = combined.slice(16, 28);
  const cipher = combined.slice(28);
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

function EncDecTool() {
  const [mode, setMode] = useState<'base64' | 'url' | 'unicode' | 'html' | 'rot13' | 'aes'>('base64');
  const [input, setInput] = useState('泊舟软件开发工作室 · Bozhou Hub');
  const [output, setOutput] = useState('');
  const [secret, setSecret] = useState('bozhou-secret-key');
  const [err, setErr] = useState('');

  const run = async (dir: 'enc' | 'dec') => {
    try {
      setErr('');
      if (mode === 'base64') {
        setOutput(dir === 'enc' ? b64EncodeUtf8(input) : b64DecodeUtf8(input));
      } else if (mode === 'url') {
        setOutput(dir === 'enc' ? encodeURIComponent(input) : decodeURIComponent(input));
      } else if (mode === 'unicode') {
        if (dir === 'enc') {
          setOutput(Array.from(input).map((c) => (c.charCodeAt(0) > 127 ? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0') : c)).join(''));
        } else {
          setOutput(input.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
        }
      } else if (mode === 'html') {
        if (dir === 'enc') {
          setOutput(input.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m)));
        } else {
          const d = document.createElement('textarea');
          d.innerHTML = input;
          setOutput(d.value);
        }
      } else if (mode === 'rot13') {
        setOutput(input.replace(/[a-zA-Z]/g, (c) => {
          const base = c <= 'Z' ? 65 : 97;
          return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
        }));
      } else if (mode === 'aes') {
        setOutput(dir === 'enc' ? await aesEncrypt(input, secret) : await aesDecrypt(input, secret));
      }
    } catch (e) {
      setErr((e as Error).message || '转换失败，请检查输入格式或密钥');
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {([
          ['base64', 'Base64'],
          ['url', 'URL 编码'],
          ['unicode', 'Unicode \\u'],
          ['html', 'HTML 实体'],
          ['rot13', 'ROT13'],
          ['aes', 'AES-256-GCM']
        ] as const).map(([k, label]) => (
          <button key={k} className={`bz-btn bz-btn--sm ${mode === k ? 'bz-btn--primary' : ''}`} onClick={() => setMode(k)}>
            {label}
          </button>
        ))}
      </div>
      {mode === 'aes' && (
        <label className="tb-field">
          <span>加密口令 (PBKDF2 + AES-256-GCM)</span>
          <input className="bz-input bz-mono" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </label>
      )}
      <div className="tb-row">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => run('enc')}>编码 / 加密 →</button>
        <button className="bz-btn bz-btn--sm" onClick={() => run('dec')}>← 解码 / 解密</button>
        {output && <button className="bz-btn bz-btn--sm" onClick={() => { setInput(output); setOutput(''); }}>结果回填输入</button>}
        {output && <button className="bz-btn bz-btn--sm" onClick={() => copyText(output)}>复制结果</button>}
      </div>
      {err && <div className="tb-err">{err}</div>}
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>输入</span>
          <textarea className="bz-input tb-ta bz-mono" rows={8} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>输出</span>
          <textarea className="bz-input tb-ta bz-mono" rows={8} readOnly value={output} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   2. 文件 & 文本 Hash 计算 (filehash)
   ============================================================ */
interface HashMap {
  label: string;
  size: number;
  md5: string;
  crc32: string;
  sha1: string;
  sha256: string;
  sha512: string;
}

function FileHashTool() {
  const [text, setText] = useState('Bozhou Hub 2026');
  const [hashes, setHashes] = useState<HashMap | null>(null);
  const [verify, setVerify] = useState('');
  const [busy, setBusy] = useState(false);

  const compute = async (bytes: Uint8Array, label: string) => {
    setBusy(true);
    try {
      const [sha1, sha256, sha512] = await Promise.all([
        digestHex('SHA-1', bytes),
        digestHex('SHA-256', bytes),
        digestHex('SHA-512', bytes)
      ]);
      setHashes({
        label,
        size: bytes.length,
        md5: md5Bytes(bytes),
        crc32: crc32Bytes(bytes),
        sha1,
        sha256,
        sha512
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    const buf = new Uint8Array(await file.arrayBuffer());
    await compute(buf, file.name);
  };

  const matchAlgo = useMemo(() => {
    if (!hashes || !verify.trim()) return '';
    const v = verify.trim().toLowerCase();
    for (const k of ['md5', 'crc32', 'sha1', 'sha256', 'sha512'] as const) {
      if (hashes[k] === v) return k.toUpperCase();
    }
    return 'NO_MATCH';
  }, [hashes, verify]);

  return (
    <div className="tb-stack">
      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-box-hd"><span>文本 Hash</span></div>
          <textarea className="bz-input tb-ta bz-mono" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="tb-row" style={{ marginTop: 8 }}>
            <button
              className="bz-btn bz-btn--primary bz-btn--sm"
              disabled={busy}
              onClick={() => compute(new TextEncoder().encode(text), 'UTF-8 文本')}
            >
              计算文本摘要
            </button>
          </div>
        </div>
        <div className="tb-box">
          <div className="tb-box-hd"><span>本地文件校验（不上传）</span></div>
          <input type="file" className="bz-input" onChange={(e) => handleFile(e.target.files?.[0])} />
          <p className="tb-muted" style={{ fontSize: 12, marginTop: 8 }}>
            支持任意本地文件计算 MD5 / CRC32 / SHA-1 / SHA-256 / SHA-512，全程在浏览器内存中完成。
          </p>
        </div>
      </div>

      {hashes && (
        <div className="tb-box">
          <div className="tb-box-hd">
            <span>摘要结果 · {hashes.label}</span>
            <span className="bz-tag">{formatBytes(hashes.size)}</span>
          </div>
          <div className="tb-list">
            {([
              ['MD5', hashes.md5],
              ['CRC32', hashes.crc32],
              ['SHA-1', hashes.sha1],
              ['SHA-256', hashes.sha256],
              ['SHA-512', hashes.sha512]
            ] as const).map(([k, v]) => (
              <div key={k} className="tb-kv">
                <span className="tb-muted" style={{ minWidth: 68 }}>{k}</span>
                <span className="bz-mono" style={{ wordBreak: 'break-all', flex: 1 }}>{v}</span>
                <button className="bz-btn bz-btn--sm" onClick={() => copyText(v)}>复制</button>
              </div>
            ))}
          </div>
          <div className="tb-row" style={{ marginTop: 12 }}>
            <input className="bz-input bz-mono" value={verify} onChange={(e) => setVerify(e.target.value)} placeholder="粘贴期望 Hash 进行自动比对…" />
            {matchAlgo && (
              <span className={`bz-tag ${matchAlgo === 'NO_MATCH' ? 'bz-tag--lamp' : 'bz-tag--jade'}`}>
                {matchAlgo === 'NO_MATCH' ? '不匹配' : `匹配 ${matchAlgo}`}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   3. 任意进制转换 (hexconvert)
   ============================================================ */
const DIGITS62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function parseBigBase(str: string, base: number): bigint | null {
  const s = str.trim();
  if (!s) return null;
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  if (!body) return null;
  let val = 0n;
  const b = BigInt(base);
  for (const ch of body) {
    const idx = base <= 36 ? DIGITS62.indexOf(ch.toLowerCase()) : DIGITS62.indexOf(ch);
    if (idx < 0 || idx >= base) return null;
    val = val * b + BigInt(idx);
  }
  return neg ? -val : val;
}

function toBigBase(num: bigint, base: number): string {
  if (num === 0n) return '0';
  const neg = num < 0n;
  let n = neg ? -num : num;
  const b = BigInt(base);
  let out = '';
  while (n > 0n) {
    out = DIGITS62[Number(n % b)] + out;
    n /= b;
  }
  return neg ? '-' + out : out;
}

function HexConvertTool() {
  const [input, setInput] = useState('20265050');
  const [fromBase, setFromBase] = useState(10);
  const val = useMemo(() => parseBigBase(input, fromBase), [input, fromBase]);
  const targets = [2, 8, 10, 16, 32, 36, 62];

  return (
    <div className="tb-stack">
      <div className="tb-row">
        <input className="bz-input bz-mono" value={input} onChange={(e) => setInput(e.target.value)} placeholder="支持超大整数" />
        <select className="bz-input" style={{ width: 130 }} value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))}>
          {targets.map((b) => <option key={b} value={b}>{b} 进制</option>)}
        </select>
      </div>
      {val === null ? (
        <div className="tb-err">当前输入包含超出 {fromBase} 进制范围的字符</div>
      ) : (
        <div className="tb-box">
          <div className="tb-list">
            {targets.map((b) => {
              const out = toBigBase(val, b);
              return (
                <div key={b} className="tb-kv">
                  <span className="tb-muted" style={{ minWidth: 72 }}>{b} 进制</span>
                  <span className="bz-mono" style={{ wordBreak: 'break-all', flex: 1 }}>{out}</span>
                  <button className="bz-btn bz-btn--sm" onClick={() => copyText(out)}>复制</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   4. Hex ⇄ 字符串 & Punycode (hexstr)
   ============================================================ */
function HexStrTool() {
  const [str, setStr] = useState('泊舟 Bozhou');
  const [hex, setHex] = useState('');
  const [domain, setDomain] = useState('泊舟.中国');
  const [punyOut, setPunyOut] = useState('');

  const toHex = () => {
    const bytes = new TextEncoder().encode(str);
    setHex(Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' '));
  };

  const fromHex = () => {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    const bytes = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    setStr(new TextDecoder().decode(bytes));
  };

  const convertPuny = () => {
    try {
      const u = new URL(`http://${domain.trim()}`);
      setPunyOut(u.hostname);
    } catch {
      setPunyOut('域名格式无效');
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-row">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={toHex}>UTF-8 → Hex 字节</button>
        <button className="bz-btn bz-btn--sm" onClick={fromHex}>Hex 字节 → UTF-8</button>
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>文本字符串</span>
          <textarea className="bz-input tb-ta bz-mono" rows={5} value={str} onChange={(e) => setStr(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>Hex 十六进制字节</span>
          <textarea className="bz-input tb-ta bz-mono" rows={5} value={hex} onChange={(e) => setHex(e.target.value)} />
        </label>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd"><span>国际化域名 Punycode 编码（浏览器原生 IDNA）</span></div>
        <div className="tb-row">
          <input className="bz-input bz-mono" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="如：泊舟.中国" />
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={convertPuny}>转换 Punycode</button>
          {punyOut && <span className="bz-mono bz-tag bz-tag--jade">{punyOut}</span>}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   5. 摩斯电码 & Web Audio 音频发报 (morse)
   ============================================================ */
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.'
};
const MORSE_REV: Record<string, string> = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

function MorseTool() {
  const [plain, setPlain] = useState('SOS BOZHOU');
  const [morse, setMorse] = useState('... --- ... / -... --- --.. .... --- ..-');
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const encode = () => {
    setMorse(
      plain
        .toUpperCase()
        .split(/\s+/)
        .map((w) => Array.from(w).map((c) => MORSE_MAP[c] || '?').join(' '))
        .join(' / ')
    );
  };

  const decode = () => {
    setPlain(
      morse
        .trim()
        .split(/\s*\/\s*/)
        .map((w) => w.trim().split(/\s+/).map((code) => MORSE_REV[code] || '?').join(''))
        .join(' ')
    );
  };

  const playAudio = () => {
    if (playing) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = ctxRef.current || new AudioCtx();
    ctxRef.current = ctx;
    const unit = 0.08;
    let t = ctx.currentTime + 0.05;
    setPlaying(true);
    for (const ch of morse) {
      if (ch === '.' || ch === '-') {
        const dur = ch === '.' ? unit : unit * 3;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 680;
        gain.gain.setValueAtTime(0.18, t);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur + unit;
      } else if (ch === ' ') {
        t += unit * 2;
      } else if (ch === '/') {
        t += unit * 4;
      }
    }
    window.setTimeout(() => setPlaying(false), Math.max(300, (t - ctx.currentTime) * 1000));
  };

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={encode}>文本 → 摩斯电码</button>
        <button className="bz-btn bz-btn--sm" onClick={decode}>摩斯电码 → 文本</button>
        <button className="bz-btn bz-btn--sm" disabled={playing} onClick={playAudio}>
          {playing ? '发报中…' : '🔊 音频播放嘀哒'}
        </button>
      </div>
      <div className="tb-grid-2">
        <label className="tb-field">
          <span>明文 (A-Z / 0-9)</span>
          <textarea className="bz-input tb-ta bz-mono" rows={5} value={plain} onChange={(e) => setPlain(e.target.value)} />
        </label>
        <label className="tb-field">
          <span>摩斯电码（/ 分隔单词）</span>
          <textarea className="bz-input tb-ta bz-mono" rows={5} value={morse} onChange={(e) => setMorse(e.target.value)} />
        </label>
      </div>
    </div>
  );
}

/* ============================================================
   6. 种子文件 (.torrent) 本地 Bencode 解析 (torrent)
   ============================================================ */
interface BDict {
  [key: string]: BVal;
}
type BVal = number | Uint8Array | BVal[] | BDict;

function decodeBencode(buf: Uint8Array): { value: BVal; infoSlice?: Uint8Array } {
  let pos = 0;
  let infoStart = -1;
  let infoEnd = -1;
  const td = new TextDecoder();

  const read = (): BVal => {
    const c = buf[pos];
    if (c === 0x69) { // 'i'
      pos++;
      const end = buf.indexOf(0x65, pos);
      const n = Number(td.decode(buf.slice(pos, end)));
      pos = end + 1;
      return n;
    }
    if (c === 0x6c) { // 'l'
      pos++;
      const arr: BVal[] = [];
      while (buf[pos] !== 0x65 && pos < buf.length) arr.push(read());
      pos++;
      return arr;
    }
    if (c === 0x64) { // 'd'
      pos++;
      const obj: Record<string, BVal> = {};
      while (buf[pos] !== 0x65 && pos < buf.length) {
        const kBytes = read() as Uint8Array;
        const key = td.decode(kBytes);
        const valStart = pos;
        obj[key] = read();
        if (key === 'info' && infoStart < 0) {
          infoStart = valStart;
          infoEnd = pos;
        }
      }
      pos++;
      return obj;
    }
    const colon = buf.indexOf(0x3a, pos);
    const len = Number(td.decode(buf.slice(pos, colon)));
    pos = colon + 1;
    const slice = buf.slice(pos, pos + len);
    pos += len;
    return slice;
  };

  const value = read();
  return { value, infoSlice: infoStart >= 0 ? buf.slice(infoStart, infoEnd) : undefined };
}

function TorrentTool() {
  const [info, setInfo] = useState<{
    name: string;
    infoHash: string;
    magnet: string;
    announce: string;
    pieceLen: number;
    totalSize: number;
    files: Array<{ path: string; size: number }>;
  } | null>(null);
  const [err, setErr] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    try {
      setErr('');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { value, infoSlice } = decodeBencode(bytes);
      const td = new TextDecoder();
      const root = value as Record<string, BVal>;
      const inf = (root.info || {}) as Record<string, BVal>;
      const name = inf.name instanceof Uint8Array ? td.decode(inf.name) : file.name;
      const announce = root.announce instanceof Uint8Array ? td.decode(root.announce) : '';
      const pieceLen = typeof inf['piece length'] === 'number' ? inf['piece length'] : 0;
      const files: Array<{ path: string; size: number }> = [];
      let totalSize = 0;
      if (Array.isArray(inf.files)) {
        for (const f of inf.files) {
          const fo = f as Record<string, BVal>;
          const len = typeof fo.length === 'number' ? fo.length : 0;
          const pArr = Array.isArray(fo.path) ? fo.path.map((p) => (p instanceof Uint8Array ? td.decode(p) : '')) : [];
          files.push({ path: pArr.join('/'), size: len });
          totalSize += len;
        }
      } else {
        totalSize = typeof inf.length === 'number' ? inf.length : 0;
        files.push({ path: name, size: totalSize });
      }
      const infoHash = infoSlice ? await digestHex('SHA-1', infoSlice) : '';
      const magnet = infoHash
        ? `magnet:?xt=urn:btih:${infoHash}&dn=${encodeURIComponent(name)}${announce ? `&tr=${encodeURIComponent(announce)}` : ''}`
        : '';
      setInfo({ name, infoHash, magnet, announce, pieceLen, totalSize, files });
    } catch (e) {
      setErr('解析失败：请确认选择的是有效的 .torrent 种子文件 (' + (e as Error).message + ')');
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>选择本地 .torrent 文件（纯本地解析，不上传）</span></div>
        <input type="file" accept=".torrent" className="bz-input" onChange={(e) => handleFile(e.target.files?.[0])} />
      </div>
      {err && <div className="tb-err">{err}</div>}
      {info && (
        <div className="tb-box">
          <div className="tb-box-hd">
            <span>{info.name}</span>
            <span className="bz-tag bz-tag--jade">{formatBytes(info.totalSize)}</span>
          </div>
          <div className="tb-list">
            <div className="tb-kv"><span className="tb-muted">InfoHash</span><span className="bz-mono">{info.infoHash}</span></div>
            <div className="tb-kv"><span className="tb-muted">Tracker</span><span className="bz-mono">{info.announce || '—'}</span></div>
            <div className="tb-kv"><span className="tb-muted">分片大小</span><span className="bz-mono">{formatBytes(info.pieceLen)}</span></div>
            <div className="tb-kv">
              <span className="tb-muted">磁力链接</span>
              <span className="bz-mono" style={{ wordBreak: 'break-all', flex: 1 }}>{info.magnet}</span>
              <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => copyText(info.magnet)}>复制磁力链</button>
            </div>
          </div>
          <div className="tb-box-hd" style={{ marginTop: 14 }}><span>包含文件 ({info.files.length})</span></div>
          <div className="tb-list" style={{ maxHeight: 240, overflow: 'auto' }}>
            {info.files.map((f, i) => (
              <div key={i} className="tb-kv">
                <span className="bz-mono" style={{ flex: 1, wordBreak: 'break-all' }}>{f.path}</span>
                <span className="tb-muted bz-mono">{formatBytes(f.size)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   7. MagicBytes 文件头识别 (magicbytes)
   ============================================================ */
const MAGIC_SIGNATURES: Array<{ hex: string; ext: string; desc: string }> = [
  { hex: '89 50 4E 47 0D 0A 1A 0A', ext: 'PNG', desc: 'Portable Network Graphics 图像' },
  { hex: 'FF D8 FF', ext: 'JPG / JPEG', desc: 'JPEG 图像文件' },
  { hex: '47 49 46 38', ext: 'GIF', desc: 'GIF87a / GIF89a 动图' },
  { hex: '52 49 46 46', ext: 'WEBP / WAV / AVI', desc: 'RIFF 容器（偏移 8 处为 WEBP/WAVE/AVI）' },
  { hex: '25 50 44 46 2D', ext: 'PDF', desc: 'Portable Document Format 文档' },
  { hex: '50 4B 03 04', ext: 'ZIP / DOCX / XLSX / APK / JAR', desc: 'PKZIP 压缩包或 Office/Android 包' },
  { hex: '1F 8B 08', ext: 'GZ / TAR.GZ', desc: 'GZIP 压缩流' },
  { hex: '37 7A BC AF 27 1C', ext: '7Z', desc: '7-Zip 压缩归档' },
  { hex: '52 61 72 21 1A 07', ext: 'RAR', desc: 'WinRAR 压缩包' },
  { hex: '7F 45 4C 46', ext: 'ELF', desc: 'Linux / Unix ELF 可执行文件' },
  { hex: '4D 5A', ext: 'EXE / DLL', desc: 'Windows PE / DOS 可执行文件' },
  { hex: '00 61 73 6D', ext: 'WASM', desc: 'WebAssembly 二进制模块' },
  { hex: '53 51 4C 69 74 65 20 66', ext: 'SQLITE', desc: 'SQLite 3 数据库文件' },
  { hex: '49 44 33', ext: 'MP3', desc: '带 ID3 标签的 MP3 音频' },
  { hex: '66 4C 61 43', ext: 'FLAC', desc: 'FLAC 无损音频' },
  { hex: '4F 67 67 53', ext: 'OGG', desc: 'Ogg 多媒体容器' },
  { hex: '1A 45 DF A3', ext: 'MKV / WEBM', desc: 'Matroska / WebM 视频容器' },
  { hex: '00 00 00', ext: 'MP4 / MOV (ftyp)', desc: 'ISO Base Media（偏移 4 为 ftyp）' },
  { hex: 'CA FE BA BE', ext: 'CLASS / Mach-O', desc: 'Java 字节码或 Apple 通用二进制' },
  { hex: 'EF BB BF', ext: 'UTF-8 BOM', desc: '带 UTF-8 字节序标记的文本' }
];

function MagicBytesTool() {
  const [detected, setDetected] = useState<{ name: string; size: number; hex: string; ascii: string; matches: typeof MAGIC_SIGNATURES } | null>(null);
  const [q, setQ] = useState('');

  const inspectFile = async (file?: File) => {
    if (!file) return;
    const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    const hex = Array.from(head, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const ascii = Array.from(head, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    const matches = MAGIC_SIGNATURES.filter((sig) => hex.startsWith(sig.hex));
    setDetected({ name: file.name, size: file.size, hex, ascii, matches });
  };

  const filtered = MAGIC_SIGNATURES.filter((s) => (s.ext + s.desc + s.hex).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>读取本地文件头前 32 字节</span></div>
        <input type="file" className="bz-input" onChange={(e) => inspectFile(e.target.files?.[0])} />
        {detected && (
          <div className="tb-list" style={{ marginTop: 12 }}>
            <div className="tb-kv"><span className="tb-muted">文件</span><span className="bz-mono">{detected.name} ({formatBytes(detected.size)})</span></div>
            <div className="tb-kv"><span className="tb-muted">HEX 头</span><span className="bz-mono">{detected.hex}</span></div>
            <div className="tb-kv"><span className="tb-muted">ASCII</span><span className="bz-mono">{detected.ascii}</span></div>
            <div className="tb-kv">
              <span className="tb-muted">识别结果</span>
              <span>
                {detected.matches.length
                  ? detected.matches.map((m) => `${m.ext} (${m.desc})`).join(' / ')
                  : '未命中常见二进制魔数（可能是纯文本或未知格式）'}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="tb-box">
        <div className="tb-box-hd">
          <span>常见文件魔数签名速查</span>
          <input className="bz-input" style={{ maxWidth: 200 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="筛选如 PNG / ZIP / PDF…" />
        </div>
        <div className="tb-list" style={{ maxHeight: 280, overflow: 'auto' }}>
          {filtered.map((s) => (
            <div key={s.hex + s.ext} className="tb-kv">
              <span className="bz-tag bz-tag--jade" style={{ minWidth: 96 }}>{s.ext}</span>
              <span className="bz-mono" style={{ minWidth: 210 }}>{s.hex}</span>
              <span className="tb-muted">{s.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CryptoToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'encdec': return <EncDecTool />;
    case 'filehash': return <FileHashTool />;
    case 'hexconvert': return <HexConvertTool />;
    case 'hexstr': return <HexStrTool />;
    case 'morse': return <MorseTool />;
    case 'torrent': return <TorrentTool />;
    case 'magicbytes': return <MagicBytesTool />;
    default: return <EncDecTool />;
  }
}
