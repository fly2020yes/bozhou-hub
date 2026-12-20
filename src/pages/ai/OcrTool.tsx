import { useCallback, useState } from 'react';
import { loadOcr, OCR_LANGS, OCR_MODELS, runOcr, type OcrLang, type OcrModel, type OcrOutput } from '../../ai/engines';
import { Icon } from '../../components/Icon';
import { ImageInput } from '../../components/ImageInput';
import type { PageProps } from '../../types/hub';

type Phase = 'idle' | 'loading' | 'running' | 'done' | 'error';

/** 图片文字识别 · PaddleOCR.js，在浏览器本地运行 */
export function OcrTool({ onToast }: PageProps) {
  const [file, setFile] = useState<Blob | null>(null);
  const [lang, setLang] = useState<OcrLang>('ch');
  const [model, setModel] = useState<OcrModel>('PP-OCRv5');
  const [phase, setPhase] = useState<Phase>('idle');
  const [err, setErr] = useState('');
  const [out, setOut] = useState<OcrOutput | null>(null);
  const [text, setText] = useState('');
  const [hover, setHover] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());

  const onFile = useCallback((f: Blob | null) => {
    setFile(f);
    setOut(null);
    setText('');
    setPhase('idle');
  }, []);

  const key = `${lang}::${model}`;
  const run = async () => {
    if (!file) return;
    setErr('');
    setOut(null);
    try {
      setPhase(loaded.has(key) ? 'running' : 'loading');
      const engine = await loadOcr(lang, model);
      setLoaded((s) => new Set(s).add(key));
      setPhase('running');
      await new Promise((r) => setTimeout(r, 30));
      const res = await runOcr(engine, file);
      setOut(res);
      setText(res.lines.map((l) => l.text).join('\n'));
      setPhase('done');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setPhase('error');
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    onToast?.('已复制识别文本');
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = 'ocr.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const busy = phase === 'loading' || phase === 'running';
  const avg = out && out.lines.length ? out.lines.reduce((n, l) => n + l.score, 0) / out.lines.length : 0;

  return (
    <div className="ai-tool">
      <div className="ai-controls">
        <label className="ai-field">
          <span>识别语言</span>
          <select className="bz-select" value={lang} onChange={(e) => setLang(e.target.value as OcrLang)} disabled={busy}>
            {OCR_LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <div className="ai-field">
          <span>模型</span>
          <div className="seg">
            {OCR_MODELS.map((m) => (
              <button key={m.id} type="button" className={model === m.id ? 'on' : ''} title={m.hint} disabled={busy} onClick={() => setModel(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ai-run">
          <span className="ai-status">
            <i className={`dot ${loaded.has(key) ? 'is-ok' : ''}`} />
            {loaded.has(key) ? '模型已就绪' : '首次使用会下载模型，之后浏览器会缓存'}
          </span>
          <button type="button" className="bz-btn bz-btn--primary" disabled={!file || busy} onClick={run}>
            {busy ? <span className="spinner sm" /> : <Icon name="scan" size={15} />}
            {phase === 'loading' ? '正在加载模型…' : phase === 'running' ? '识别中…' : '开始识别'}
          </button>
        </div>
      </div>

      <div className="ai-split">
        <section className="ai-pane">
          <header className="ai-pane-h">
            <h3>原图</h3>
            {out && <span className="bz-badge is-ok">{out.lines.length} 行</span>}
          </header>
          <ImageInput
            file={file}
            onFile={onFile}
            minHeight={340}
            overlay={(sz) =>
              out ? (
                <svg viewBox={`0 0 ${sz.w} ${sz.h}`} preserveAspectRatio="none" className="ocr-boxes">
                  {out.lines.map((l, i) => (
                    <polygon
                      key={i}
                      points={l.poly.map((p) => `${p.x},${p.y}`).join(' ')}
                      className={hover === i ? 'on' : ''}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                    />
                  ))}
                </svg>
              ) : null
            }
          />
        </section>

        <section className="ai-pane">
          <header className="ai-pane-h">
            <h3>识别结果</h3>
            <div className="ai-pane-actions">
              <button type="button" className="bz-btn bz-btn--sm" disabled={!text} onClick={copy}>
                <Icon name="copy" size={13} />
                复制全文
              </button>
              <button type="button" className="bz-btn bz-btn--sm" disabled={!text} onClick={download}>
                <Icon name="download" size={13} />
                .txt
              </button>
            </div>
          </header>

          {phase === 'error' ? (
            <div className="ai-msg is-err">
              <Icon name="x" size={16} />
              <div>
                <strong>识别失败</strong>
                <p>{err || '模型加载或推理出错。'} 可以换一个模型再试，或检查网络能否访问飞桨模型仓库。</p>
              </div>
            </div>
          ) : out ? (
            <>
              <textarea className="bz-textarea ai-text" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
              <div className="ai-meta">
                <span>耗时 <b className="bz-num">{out.ms}</b> ms</span>
                <span>平均置信度 <b className="bz-num">{(avg * 100).toFixed(1)}%</b></span>
                <span>运行于 <b>{out.backend}</b></span>
              </div>
              <ol className="ocr-lines">
                {out.lines.map((l, i) => (
                  <li key={i} className={hover === i ? 'on' : ''} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                    <span className="ocr-line-no bz-num">{i + 1}</span>
                    <span className="ocr-line-text">{l.text}</span>
                    <span className={`ocr-line-score bz-num${l.score < 0.8 ? ' is-low' : ''}`}>{Math.round(l.score * 100)}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="ai-placeholder">
              {busy ? (
                <>
                  <span className="spinner" />
                  <p>{phase === 'loading' ? '正在下载并初始化模型（约 10–20 MB）…' : '正在识别…'}</p>
                </>
              ) : (
                <>
                  <Icon name="scan" size={22} />
                  <p>{file ? '点击「开始识别」' : '先放入一张图片'}</p>
                  <span>文字会按行列出，悬停可在原图上定位</span>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
