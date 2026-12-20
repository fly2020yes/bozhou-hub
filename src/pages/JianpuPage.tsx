import { useEffect, useMemo, useRef, useState } from 'react';
import type { RouteId } from '../types/hub';

interface JianpuPageProps {
  onNavigate: (route: RouteId) => void;
  onToast: (msg: string) => void;
}

interface PresetSong {
  id: string;
  name: string;
  title: string;
  key: string;
  bpm: number;
  text: string;
}

const PRESETS: PresetSong[] = [
  {
    id: 'star',
    name: '小星星',
    title: '小星星 · 经典变奏',
    key: 'C',
    bpm: 108,
    text: '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - | 5 5 4 4 | 3 3 2 - | 5 5 4 4 | 3 3 2 -'
  },
  {
    id: 'lanting',
    name: '兰亭序 (片段)',
    title: '兰亭序 · 旋律草稿',
    key: 'G',
    bpm: 88,
    text: "3 5 6 5 | 3 2 3 - | 6, 1 2 3 | 5 3 2 - | 3 5 6 1' | 6 5 3 - | 2 3 5 3 | 2 1 1 -"
  },
  {
    id: 'sunny',
    name: '晴天 (前奏)',
    title: '晴天 · 旋律草稿',
    key: 'G',
    bpm: 96,
    text: "3 2 3 5 | 6 5 3 - | 1 2 3 5 | 3 2 2 - | 3 5 6 1' | 7 6 5 - | 4 3 2 3 | 1 - 0 -"
  },
  {
    id: 'farewell',
    name: '送别',
    title: '送别 · 长亭外',
    key: 'F',
    bpm: 84,
    text: "5 3 5 1' | 6 1' 5 - | 5 1 2 3 | 2 1 2 - | 5 3 5 1' | 7 6 1' 5 | 5 2 3 4 | 7, 1 -"
  }
];

const KEY_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9
};

const SCALE_SEMITONES: Record<string, number> = {
  '1': 0,
  '2': 2,
  '3': 4,
  '4': 5,
  '5': 7,
  '6': 9,
  '7': 11
};

type Timbre = 'triangle' | 'sine' | 'musicbox';

interface ParsedToken {
  idx: number;
  raw: string;
  base: string;
  hi: boolean;
  lo: boolean;
  isDash: boolean;
}

export function JianpuPage({ onNavigate, onToast }: JianpuPageProps) {
  const [presetId, setPresetId] = useState('star');
  const [songTitle, setSongTitle] = useState(PRESETS[0].title);
  const [keySig, setKeySig] = useState(PRESETS[0].key);
  const [bpm, setBpm] = useState(PRESETS[0].bpm);
  const [timbre, setTimbre] = useState<Timbre>('triangle');
  const [scoreText, setScoreText] = useState(PRESETS[0].text);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(-1);
  const [statusText, setStatusText] = useState('就绪 · 点击右上角「合成器试听」或点击右侧任意音符即可发声');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const playingRef = useRef(false);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const parsed = useMemo(() => {
    const rawBars = scoreText
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    let idx = 0;
    const flat: ParsedToken[] = [];
    const bars = rawBars.map((barStr, bi) => {
      const tokens = barStr
        .split(/\s+/)
        .filter(Boolean)
        .map((raw) => {
          const hi = raw.includes("'");
          const lo = raw.includes(',');
          const base = raw.replace(/['`,]/g, '') || '-';
          const isDash = base === '-' || base === '0';
          const tk: ParsedToken = { idx: idx++, raw, base, hi, lo, isDash };
          flat.push(tk);
          return tk;
        });
      return { id: bi, tokens };
    });
    return { bars, flat };
  }, [scoreText]);

  const ensureAudio = () => {
    if (!audioCtxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playTone = (tk: ParsedToken, durSec: number) => {
    if (!(tk.base in SCALE_SEMITONES)) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const semi =
      SCALE_SEMITONES[tk.base] +
      (KEY_OFFSETS[keySig] ?? 0) +
      (tk.hi ? 12 : 0) +
      (tk.lo ? -12 : 0);
    const freq = 261.63 * Math.pow(2, semi / 12);
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = timbre === 'musicbox' ? 'sine' : timbre;
    osc.frequency.setValueAtTime(freq, now);

    if (timbre === 'musicbox') {
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.06, now);
      overGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.65);
      overtone.connect(overGain);
      overGain.connect(ctx.destination);
      overtone.start(now);
      overtone.stop(now + durSec * 0.7);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.04);
  };

  const stopPlay = (msg?: string) => {
    playingRef.current = false;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setPlayingIdx(-1);
    if (msg) setStatusText(msg);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlay('已停止演奏');
      return;
    }
    if (!parsed.flat.length) return;
    ensureAudio();
    playingRef.current = true;
    setIsPlaying(true);
    setStatusText(`正在演奏「${songTitle}」· 1=${keySig} · ${bpm} BPM`);

    const stepMs = Math.round(60000 / bpm);
    let cursor = 0;

    const tick = () => {
      if (!playingRef.current || cursor >= parsed.flat.length) {
        stopPlay('演奏完成 · 可调整调号、音色或 BPM 再次试听');
        return;
      }
      const tk = parsed.flat[cursor];
      setPlayingIdx(tk.idx);
      if (!tk.isDash) {
        playTone(tk, (stepMs / 1000) * 0.92);
      }
      cursor += 1;
      timerRef.current = window.setTimeout(tick, stepMs);
    };

    tick();
  };

  const loadPreset = (song: PresetSong) => {
    stopPlay();
    setPresetId(song.id);
    setSongTitle(song.title);
    setKeySig(song.key);
    setBpm(song.bpm);
    setScoreText(song.text);
    setStatusText(`已载入预设曲目「${song.name}」`);
  };

  const handleCopyScore = async () => {
    const content = `# ${songTitle}\n调号: 1=${keySig} | 速度: ${bpm} BPM\n\n${scoreText}\n`;
    try {
      await navigator.clipboard.writeText(content);
      onToast('已复制简谱文本到剪贴板');
    } catch {
      onToast('浏览器限制剪贴板访问，请手动复制左侧文本框');
    }
  };

  const handleDownloadTxt = () => {
    const content = `${songTitle}\n调号: 1=${keySig} | 速度: ${bpm} BPM\n\n${scoreText}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${songTitle.replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('已导出简谱 .txt 文件');
  };

  const noteCount = parsed.flat.filter((t) => !t.isDash).length;

  return (
    <>
      <header className="bz-header">
        <div>
          <div className="bz-crumb">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
            >
              泊舟
            </a>
            <i>/</i>
            <span>简谱与媒体</span>
            <i>/</i>
            <span>简谱工作台</span>
          </div>
          <h1 className="bz-h1">
            简谱工作台 <em>JIANPU STUDIO</em>
          </h1>
          <div className="bz-sub">
            纯浏览器 Web Audio 合成器与简谱实时排版，支持多音色、移调与离线导出
          </div>
        </div>

        <div className="bz-header-r">
          <button type="button" className="bz-btn" onClick={handleCopyScore}>
            复制谱面
          </button>
          <button type="button" className="bz-btn" onClick={handleDownloadTxt}>
            导出 .txt
          </button>
          <button type="button" className="bz-btn bz-btn--primary" onClick={togglePlay}>
            {isPlaying ? '■ 停止演奏' : '▶ 合成器试听'}
          </button>
        </div>
      </header>

      <section className="bz-split">
        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">简谱编排区</h2>
            <span>SYNTAX v1</span>
          </div>

          <div className="bz-tabs" style={{ marginBottom: 14 }}>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={presetId === p.id ? 'bz-tab on' : 'bz-tab'}
                onClick={() => loadPreset(p)}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="bz-label">曲目标题</label>
              <div className="bz-input" style={{ height: 36 }}>
                <input
                  type="text"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="bz-label">合成器音色</label>
              <select
                className="bz-select"
                style={{ width: '100%' }}
                value={timbre}
                onChange={(e) => setTimbre(e.target.value as Timbre)}
              >
                <option value="triangle">柔音电钢 (Triangle)</option>
                <option value="sine">清笛纯净 (Sine)</option>
                <option value="musicbox">八音盒泛音 (Music Box)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="bz-label">调号 KEY（1 = {keySig}）</label>
              <select
                className="bz-select"
                style={{ width: '100%' }}
                value={keySig}
                onChange={(e) => setKeySig(e.target.value)}
              >
                <option value="C">1 = C (原调)</option>
                <option value="D">1 = D (+2 半音)</option>
                <option value="E">1 = E (+4 半音)</option>
                <option value="F">1 = F (+5 半音)</option>
                <option value="G">1 = G (+7 半音)</option>
                <option value="A">1 = A (+9 半音)</option>
              </select>
            </div>
            <div>
              <label className="bz-label">
                速度 TEMPO · <span className="bz-num" style={{ color: 'var(--bz-jade)' }}>{bpm} BPM</span>
              </label>
              <input
                className="bz-range"
                style={{ width: '100%', marginTop: 8 }}
                type="range"
                min={54}
                max={160}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
              />
            </div>
          </div>

          <textarea
            className="bz-textarea"
            value={scoreText}
            onChange={(e) => setScoreText(e.target.value)}
          />
          <p className="bz-muted" style={{ marginTop: 10 }}>
            语法说明：<code>1-7</code> 为音符，<code>0</code> 为休止，<code>-</code> 延音，<code>&apos;</code> 高八度，<code>,</code> 低八度，<code>|</code> 分隔小节。
          </p>
        </div>

        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">实时谱面预览</h2>
            <span>{noteCount} 个音符 · 点击单音试听</span>
          </div>

          <div className="jp-sheet">
            <div className="jp-sheet-head">
              <div className="jp-sheet-title">{songTitle}</div>
              <div className="jp-sheet-meta">
                <span>
                  调号 <b>1={keySig}</b>
                </span>
                <span>
                  拍号 <b>4/4</b>
                </span>
                <span>
                  速度 <b>♩={bpm}</b>
                </span>
              </div>
            </div>

            <div className="jp-bars">
              {parsed.bars.map((bar) => (
                <div key={bar.id} className="jp-bar">
                  {bar.tokens.map((tk) => {
                    const cls =
                      tk.idx === playingIdx
                        ? 'jp-note playing'
                        : tk.isDash
                          ? 'jp-note dash'
                          : 'jp-note';
                    return (
                      <button
                        key={tk.idx}
                        type="button"
                        className={cls}
                        onClick={() => {
                          if (tk.isDash) return;
                          playTone(tk, 0.42);
                          setPlayingIdx(tk.idx);
                          setStatusText(`单音试听：音符 ${tk.raw}（1=${keySig}）`);
                          window.setTimeout(() => {
                            if (!playingRef.current) {
                              setPlayingIdx((prev) => (prev === tk.idx ? -1 : prev));
                            }
                          }, 300);
                        }}
                      >
                        {tk.hi && <span className="jp-dot-hi">·</span>}
                        <span>{tk.base}</span>
                        {tk.lo && <span className="jp-dot-lo">·</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="bz-banner" style={{ marginTop: 18 }}>
        <span className="bz-dot bz-dot--live" />
        <span style={{ flex: 1, fontSize: 13, color: 'var(--bz-ink-2)' }}>
          <b style={{ color: 'var(--bz-ink)' }}>运行状态：</b>
          {statusText}
        </span>
        <span className="bz-num" style={{ fontSize: 11, color: 'var(--bz-ink-3)' }}>
          PURE BROWSER · ZERO UPLOAD
        </span>
      </div>
    </>
  );
}
