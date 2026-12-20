import { useEffect, useRef, useState } from 'react';

/* ============================================================
   1. 专业节拍器 (metronome) — Web Audio API
   ============================================================ */
function MetronomeTool() {
  const [bpm, setBpm] = useState(100);
  const [beats, setBeats] = useState(4);
  const [running, setRunning] = useState(false);
  const [curBeat, setCurBeat] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const beatIdxRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);

  const clickTone = (accent: boolean) => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = ctxRef.current || new AudioCtx();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = accent ? 1040 : 720;
    gain.gain.setValueAtTime(accent ? 0.35 : 0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  };

  useEffect(() => {
    if (!running) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    beatIdxRef.current = 0;
    const tick = () => {
      const b = (beatIdxRef.current % beats) + 1;
      beatIdxRef.current++;
      setCurBeat(b);
      clickTone(b === 1);
    };
    tick();
    timerRef.current = window.setInterval(tick, (60 / bpm) * 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running, bpm, beats]);

  const handleTap = () => {
    const now = performance.now();
    const arr = tapTimesRef.current.filter((t) => now - t < 2500);
    arr.push(now);
    tapTimesRef.current = arr;
    if (arr.length >= 2) {
      const avg = (arr[arr.length - 1] - arr[0]) / (arr.length - 1);
      const next = Math.round(Math.min(240, Math.max(30, 60000 / avg)));
      setBpm(next);
    }
  };

  return (
    <div className="tb-stack">
      <div className="tb-box" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 52, fontWeight: 700, color: 'var(--bz-jade)' }} className="bz-mono">{bpm} <small style={{ fontSize: 16 }}>BPM</small></div>
        <div className="tb-row" style={{ justifyContent: 'center', margin: '18px 0' }}>
          {Array.from({ length: beats }, (_, i) => (
            <span
              key={i}
              style={{
                width: 22, height: 22, borderRadius: '50%',
                background: curBeat === i + 1 ? (i === 0 ? 'var(--bz-lamp)' : 'var(--bz-jade)') : 'var(--bz-bg-3)',
                border: '1px solid var(--bz-line)',
                transition: 'transform .08s',
                transform: curBeat === i + 1 ? 'scale(1.22)' : 'scale(1)'
              }}
            />
          ))}
        </div>
        <input type="range" min={30} max={240} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} style={{ width: '100%', maxWidth: 420 }} />
        <div className="tb-row tb-wrap" style={{ justifyContent: 'center', marginTop: 14 }}>
          <button className="bz-btn bz-btn--primary" onClick={() => setRunning((r) => !r)}>
            {running ? '停止节拍器' : '开始打拍'}
          </button>
          <button className="bz-btn" onClick={handleTap}>Tap 测速</button>
          {[2, 3, 4, 6].map((b) => (
            <button key={b} className={`bz-btn bz-btn--sm ${beats === b ? 'bz-btn--primary' : ''}`} onClick={() => setBeats(b)}>{b}/4 拍</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   2. 吉他调音器 (tuner) — 标准 6 弦发声 + 麦克风音高检测
   ============================================================ */
const GUITAR_STRINGS = [
  { num: 6, note: 'E2', freq: 82.41 },
  { num: 5, note: 'A2', freq: 110.0 },
  { num: 4, note: 'D3', freq: 146.83 },
  { num: 3, note: 'G3', freq: 196.0 },
  { num: 2, note: 'B3', freq: 246.94 },
  { num: 1, note: 'E4', freq: 329.63 }
];

function autoCorrelate(buf: Float32Array, sampleRate: number): number {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.015) return -1;
  const minOffset = Math.floor(sampleRate / 450);
  const maxOffset = Math.floor(sampleRate / 65);
  let bestOffset = -1;
  let bestCorr = 0;
  for (let offset = minOffset; offset <= maxOffset; offset++) {
    let corr = 0;
    for (let i = 0; i < buf.length - offset; i++) corr += buf[i] * buf[i + offset];
    if (corr > bestCorr) {
      bestCorr = corr;
      bestOffset = offset;
    }
  }
  return bestOffset > 0 ? sampleRate / bestOffset : -1;
}

function TunerTool() {
  const [listening, setListening] = useState(false);
  const [detectedHz, setDetectedHz] = useState<number | null>(null);
  const [micErr, setMicErr] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const playString = (freq: number) => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.0);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.05);
  };

  const stopMic = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setListening(false);
  };

  useEffect(() => stopMic, []);

  const startMic = async () => {
    try {
      setMicErr('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      setListening(true);
      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        const hz = autoCorrelate(buf, ctx.sampleRate);
        if (hz > 0) setDetectedHz(hz);
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setMicErr('无法访问麦克风（可能需要 HTTPS 环境或浏览器授权），仍可点击下方琴弦播放标准音听耳调音。');
    }
  };

  const nearest = detectedHz
    ? GUITAR_STRINGS.reduce((a, b) => (Math.abs(b.freq - detectedHz) < Math.abs(a.freq - detectedHz) ? b : a))
    : null;
  const cents = detectedHz && nearest ? Math.round(1200 * Math.log2(detectedHz / nearest.freq)) : 0;

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>标准 6 弦基准音（点击发声听音校弦）</span></div>
        <div className="tb-row tb-wrap">
          {GUITAR_STRINGS.map((s) => (
            <button key={s.num} className="bz-btn" onClick={() => playString(s.freq)}>
              <strong>{s.num} 弦 · {s.note}</strong>
              <span className="bz-mono tb-muted">{s.freq}Hz</span>
            </button>
          ))}
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd">
          <span>麦克风实时测音</span>
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={listening ? stopMic : startMic}>
            {listening ? '停止监听' : '开启麦克风检测'}
          </button>
        </div>
        {micErr && <div className="tb-err" style={{ marginTop: 8 }}>{micErr}</div>}
        {detectedHz && nearest ? (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <div style={{ fontSize: 38, fontWeight: 700, color: Math.abs(cents) <= 5 ? 'var(--bz-jade)' : 'var(--bz-lamp)' }} className="bz-mono">
              {nearest.note} ({detectedHz.toFixed(1)} Hz)
            </div>
            <div className="tb-muted">偏差：{cents > 0 ? `+${cents}` : cents} 音分 · {Math.abs(cents) <= 5 ? '音准已到位 ✓' : cents > 0 ? '偏高（请放松琴弦）' : '偏低（请拧紧琴弦）'}</div>
          </div>
        ) : (
          <div className="tb-muted" style={{ padding: 12 }}>开启麦克风后拨动单根琴弦，即可显示实时频率与音分偏差。</div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   3. 多通道计时器 & 番茄钟 (timer)
   ============================================================ */
interface TimerItem {
  id: string;
  label: string;
  remainSec: number;
  running: boolean;
}

function chime() {
  try {
    const ctx = new AudioContext();
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.38);
    });
  } catch { /* ignore */ }
}

function fmtSec(total: number): string {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}

function TimerTool() {
  const [timers, setTimers] = useState<TimerItem[]>([
    { id: 't1', label: '番茄专注', remainSec: 25 * 60, running: false },
    { id: 't2', label: '泡茶/煮面', remainSec: 3 * 60, running: false }
  ]);
  const [newLabel, setNewLabel] = useState('自定义倒计时');
  const [newMin, setNewMin] = useState(5);

  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running) return t;
          if (t.remainSec <= 1) {
            chime();
            return { ...t, remainSec: 0, running: false };
          }
          return { ...t, remainSec: t.remainSec - 1 };
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    const start = performance.now() - swMs;
    const id = window.setInterval(() => setSwMs(performance.now() - start), 50);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const addTimer = () => {
    setTimers((prev) => [...prev, { id: String(Date.now()), label: newLabel || '倒计时', remainSec: Math.max(5, newMin * 60), running: false }]);
  };

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>多通道倒计时 &amp; 番茄钟</span></div>
        <div className="tb-row tb-wrap" style={{ marginBottom: 12 }}>
          <input className="bz-input" style={{ maxWidth: 180 }} value={newLabel} onChange={(e) => setNewLabel(e.target.value)} />
          <input type="number" min={1} className="bz-input bz-mono" style={{ width: 80 }} value={newMin} onChange={(e) => setNewMin(Number(e.target.value))} />
          <span>分钟</span>
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={addTimer}>+ 添加通道</button>
        </div>
        <div className="tb-list">
          {timers.map((t) => (
            <div key={t.id} className="tb-kv">
              <strong style={{ minWidth: 110 }}>{t.label}</strong>
              <span className="bz-mono" style={{ fontSize: 22, color: t.remainSec === 0 ? 'var(--bz-lamp)' : 'var(--bz-jade)', flex: 1 }}>
                {fmtSec(t.remainSec)}
              </span>
              <button className="bz-btn bz-btn--sm" onClick={() => setTimers((p) => p.map((x) => x.id === t.id ? { ...x, running: !x.running } : x))}>
                {t.running ? '暂停' : '开始'}
              </button>
              <button className="bz-btn bz-btn--sm" onClick={() => setTimers((p) => p.filter((x) => x.id !== t.id))}>删除</button>
            </div>
          ))}
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>精准秒表</span></div>
        <div className="tb-row tb-wrap">
          <strong className="bz-mono" style={{ fontSize: 28, minWidth: 160 }}>
            {fmtSec(swMs / 1000)}.{String(Math.floor((swMs % 1000) / 10)).padStart(2, '0')}
          </strong>
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => setSwRunning((r) => !r)}>{swRunning ? '暂停' : '开始'}</button>
          <button className="bz-btn bz-btn--sm" onClick={() => { setSwRunning(false); setSwMs(0); }}>归零</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   4. 抛硬币 & 今天吃什么 (random-fun)
   ============================================================ */
function RandomFunTool() {
  const [coin, setCoin] = useState<'正' | '反'>('正');
  const [flipping, setFlipping] = useState(false);
  const [counts, setCounts] = useState({ heads: 0, tails: 0 });

  const [menuText, setMenuText] = useState('兰州拉面\n黄焖鸡米饭\n麻辣烫\n轻食沙拉\n烤肉拌饭\n寿司拼盘\n重庆小面\n猪脚饭\n咖喱猪排\n火锅');
  const [picked, setPicked] = useState('');
  const [rolling, setRolling] = useState(false);

  const flip = () => {
    setFlipping(true);
    window.setTimeout(() => {
      const next = Math.random() < 0.5 ? '正' : '反';
      setCoin(next);
      setCounts((c) => (next === '正' ? { ...c, heads: c.heads + 1 } : { ...c, tails: c.tails + 1 }));
      setFlipping(false);
    }, 360);
  };

  const pickFood = () => {
    const items = menuText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (!items.length || rolling) return;
    setRolling(true);
    let step = 0;
    const id = window.setInterval(() => {
      setPicked(items[Math.floor(Math.random() * items.length)]);
      if (++step >= 16) {
        window.clearInterval(id);
        setRolling(false);
      }
    }, 65);
  };

  return (
    <div className="tb-grid-2">
      <div className="tb-box" style={{ textAlign: 'center' }}>
        <div className="tb-box-hd"><span>在线抛硬币</span></div>
        <div
          style={{
            width: 112, height: 112, margin: '20px auto', borderRadius: '50%',
            display: 'grid', placeItems: 'center', fontSize: 38, fontWeight: 700,
            background: 'linear-gradient(135deg, var(--bz-lamp), #8c5c26)', color: '#0b111a',
            transform: flipping ? 'rotateY(540deg)' : 'rotateY(0deg)', transition: 'transform .36s ease'
          }}
        >
          {coin}
        </div>
        <button className="bz-btn bz-btn--primary" onClick={flip}>抛一次硬币</button>
        <div className="tb-muted bz-mono" style={{ marginTop: 12 }}>
          正面 {counts.heads} 次 · 反面 {counts.tails} 次
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>今天吃什么 · 随机抽签</span></div>
        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--bz-jade)', textAlign: 'center', padding: '14px 0' }}>
          {picked || '点击下方抽签'}
        </div>
        <div style={{ textAlign: 'center', marginBottom: 10 }}>
          <button className="bz-btn bz-btn--primary" disabled={rolling} onClick={pickFood}>
            {rolling ? '抽签中…' : '帮我决定！'}
          </button>
        </div>
        <textarea className="bz-input tb-ta" rows={5} value={menuText} onChange={(e) => setMenuText(e.target.value)} placeholder="每行一个候选菜单…" />
      </div>
    </div>
  );
}

/* ============================================================
   5. 亲戚称谓计算器 (relationship)
   ============================================================ */
const REL_MAP: Record<string, string> = {
  '父': '爸爸', '母': '妈妈', '兄': '哥哥', '弟': '弟弟', '姐': '姐姐', '妹': '妹妹', '夫': '老公', '妻': '老婆', '子': '儿子', '女': '女儿',
  '父,父': '爷爷', '父,母': '奶奶', '母,父': '外公 / 姥爷', '母,母': '外婆 / 姥姥',
  '父,兄': '伯父 / 大伯', '父,弟': '叔叔', '父,姐': '姑妈', '父,妹': '姑姑',
  '母,兄': '大舅', '母,弟': '舅舅', '母,姐': '大姨', '母,妹': '阿姨 / 小姨',
  '父,兄,妻': '伯母 / 大娘', '父,弟,妻': '婶婶', '父,姐,夫': '姑父', '父,妹,夫': '姑父',
  '母,兄,妻': '舅妈', '母,弟,妻': '舅妈', '母,姐,夫': '姨父', '母,妹,夫': '姨父',
  '父,兄,子': '堂哥 / 堂弟', '父,兄,女': '堂姐 / 堂妹', '父,弟,子': '堂哥 / 堂弟', '父,弟,女': '堂姐 / 堂妹',
  '父,姐,子': '表哥 / 表弟', '父,妹,子': '表哥 / 表弟', '母,兄,子': '表哥 / 表弟', '母,弟,子': '表哥 / 表弟', '母,姐,子': '表哥 / 表弟', '母,妹,子': '表哥 / 表弟',
  '父,姐,女': '表姐 / 表妹', '父,妹,女': '表姐 / 表妹', '母,兄,女': '表姐 / 表妹', '母,弟,女': '表姐 / 表妹', '母,姐,女': '表姐 / 表妹', '母,妹,女': '表姐 / 表妹',
  '夫,父': '公公', '夫,母': '婆婆', '妻,父': '岳父 / 老丈人', '妻,母': '岳母 / 丈母娘',
  '夫,兄': '大伯子', '夫,弟': '小叔子', '夫,姐': '大姑姐', '夫,妹': '小姑子',
  '妻,兄': '大舅哥', '妻,弟': '小舅子', '妻,姐': '大姨姐', '妻,妹': '小姨子',
  '兄,妻': '嫂子', '弟,妻': '弟妹', '姐,夫': '姐夫', '妹,夫': '妹夫',
  '兄,子': '侄子', '兄,女': '侄女', '弟,子': '侄子', '弟,女': '侄女',
  '姐,子': '外甥', '姐,女': '外甥女', '妹,子': '外甥', '妹,女': '外甥女',
  '子,妻': '儿媳妇', '女,夫': '女婿',
  '子,子': '孙子', '子,女': '孙女', '女,子': '外孙', '女,女': '外孙女',
  '父,父,父': '曾祖父 / 太爷爷', '父,父,母': '曾祖母 / 太奶奶',
  '母,父,父': '外曾祖父', '母,父,母': '外曾祖母'
};

function RelationshipTool() {
  const [chain, setChain] = useState<string[]>(['父', '兄', '妻']);
  const btns: Array<[string, string]> = [
    ['父', '爸爸'], ['母', '妈妈'], ['夫', '老公'], ['妻', '老婆'],
    ['兄', '哥哥'], ['弟', '弟弟'], ['姐', '姐姐'], ['妹', '妹妹'],
    ['子', '儿子'], ['女', '女儿']
  ];
  const key = chain.join(',');
  const result = chain.length === 0 ? '我自己' : REL_MAP[key] || '关系链较远（建议简化为 2–3 级直系/旁系组合）';

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-muted" style={{ fontSize: 13 }}>我的 → {chain.map((k) => btns.find((b) => b[0] === k)?.[1]).join(' 的 ') || '（点击下方按钮构建关系链）'}</div>
        <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--bz-lamp-hi)', marginTop: 10 }}>{result}</div>
      </div>
      <div className="tb-row tb-wrap">
        {btns.map(([k, label]) => (
          <button key={k} className="bz-btn" onClick={() => setChain((c) => [...c.slice(0, 4), k])}>的 {label}</button>
        ))}
        <button className="bz-btn bz-btn--sm" onClick={() => setChain((c) => c.slice(0, -1))}>← 回退一级</button>
        <button className="bz-btn bz-btn--sm" onClick={() => setChain([])}>清空</button>
      </div>
    </div>
  );
}

export default function LifeMusicToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'metronome': return <MetronomeTool />;
    case 'tuner': return <TunerTool />;
    case 'timer': return <TimerTool />;
    case 'random-fun': return <RandomFunTool />;
    case 'relationship': return <RelationshipTool />;
    default: return <MetronomeTool />;
  }
}
