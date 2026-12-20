import { useCallback, useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { loadMfr, MFR_SIZE_MB, MFR_SOURCES, tidyLatex, type MfrSource } from '../../ai/engines';
import { Icon } from '../../components/Icon';
import { ImageInput } from '../../components/ImageInput';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { PageProps } from '../../types/hub';

type Phase = 'idle' | 'loading' | 'running' | 'done' | 'error';

/** 公式识别 · Pix2Text MFR 1.5，在浏览器本地运行 */
export function LatexOcrTool({ onToast }: PageProps) {
  const [file, setFile] = useState<Blob | null>(null);
  const [source, setSource] = useLocalStorage<MfrSource>('bozhou.mfrSource.v1', 'hf');
  const [phase, setPhase] = useState<Phase>('idle');
  const [err, setErr] = useState('');
  const [raw, setRaw] = useState('');
  const [latex, setLatex] = useState('');
  const [ms, setMs] = useState(0);
  const [ready, setReady] = useState(false);

  const onFile = useCallback((f: Blob | null) => {
    setFile(f);
    setLatex('');
    setRaw('');
    setPhase('idle');
  }, []);

  const run = async () => {
    if (!file) return;
    setErr('');
    try {
      setPhase(ready ? 'running' : 'loading');
      const engine = await loadMfr(source);
      setReady(true);
      setPhase('running');
      const t0 = performance.now();
      const res = await engine.recognize(file, { maxNewTokens: 512 });
      setMs(Math.round(performance.now() - t0));
      setRaw(res.text);
      setLatex(tidyLatex(res.text));
      setPhase('done');
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setPhase('error');
    }
  };

  const preview = useMemo(() => {
    if (!latex) return { html: '', error: '' };
    try {
      return { html: katex.renderToString(latex, { displayMode: true, throwOnError: true, strict: 'ignore' }), error: '' };
    } catch (e) {
      return { html: '', error: e instanceof Error ? e.message.replace(/^KaTeX parse error:\s*/, '') : '无法渲染' };
    }
  }, [latex]);

  const copy = async (s: string, label: string) => {
    await navigator.clipboard.writeText(s);
    onToast?.(`已复制 ${label}`);
  };

  const busy = phase === 'loading' || phase === 'running';

  return (
    <div className="ai-tool">
      <div className="ai-controls">
        <div className="ai-field">
          <span>模型下载源</span>
          <div className="seg">
            {MFR_SOURCES.map((s) => (
              <button key={s.id} type="button" className={source === s.id ? 'on' : ''} disabled={busy} onClick={() => setSource(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ai-run">
          <span className="ai-status">
            <i className={`dot ${ready ? 'is-ok' : ''}`} />
            {ready ? '模型已就绪' : `首次使用需下载约 ${MFR_SIZE_MB} MB 模型，之后浏览器会缓存`}
          </span>
          <button type="button" className="bz-btn bz-btn--primary" disabled={!file || busy} onClick={run}>
            {busy ? <span className="spinner sm" /> : <Icon name="sigma" size={15} />}
            {phase === 'loading' ? '正在加载模型…' : phase === 'running' ? '识别中…' : '识别公式'}
          </button>
        </div>
      </div>

      <div className="ai-split">
        <section className="ai-pane">
          <header className="ai-pane-h">
            <h3>公式图片</h3>
            <span className="muted-sm">一次一个公式，截图越贴边越准</span>
          </header>
          <ImageInput file={file} onFile={onFile} minHeight={220} hint="截图后直接 Ctrl + V，印刷体效果最好" />
        </section>

        <section className="ai-pane">
          <header className="ai-pane-h">
            <h3>LaTeX</h3>
            <div className="ai-pane-actions">
              <button type="button" className="bz-btn bz-btn--sm" disabled={!latex} onClick={() => copy(latex, 'LaTeX')}>
                <Icon name="copy" size={13} />
                复制
              </button>
              <button type="button" className="bz-btn bz-btn--sm" disabled={!latex} onClick={() => copy(`$${latex}$`, '行内公式')}>
                $…$
              </button>
              <button type="button" className="bz-btn bz-btn--sm" disabled={!latex} onClick={() => copy(`$$\n${latex}\n$$`, '块级公式')}>
                $$…$$
              </button>
            </div>
          </header>

          {phase === 'error' ? (
            <div className="ai-msg is-err">
              <Icon name="x" size={16} />
              <div>
                <strong>识别失败</strong>
                <p>
                  {err || '模型加载或推理出错。'}
                  {source === 'hf' ? ' 国内网络可以把下载源切换到 hf-mirror 再试。' : ''}
                </p>
              </div>
            </div>
          ) : latex ? (
            <>
              <textarea className="bz-textarea ai-latex" value={latex} onChange={(e) => setLatex(e.target.value)} spellCheck={false} />
              <div className="ai-meta">
                <span>耗时 <b className="bz-num">{ms}</b> ms</span>
                <button type="button" className="link-btn" onClick={() => setLatex(raw)}>
                  恢复模型原始输出
                </button>
                <button type="button" className="link-btn" onClick={() => setLatex(tidyLatex(latex))}>
                  整理空格
                </button>
              </div>
              <div className="latex-preview">
                <span className="latex-preview-label">预览</span>
                {preview.error ? <p className="latex-err">无法渲染：{preview.error}</p> : <div dangerouslySetInnerHTML={{ __html: preview.html }} />}
              </div>
            </>
          ) : (
            <div className="ai-placeholder">
              {busy ? (
                <>
                  <span className="spinner" />
                  <p>{phase === 'loading' ? `正在下载并初始化模型（约 ${MFR_SIZE_MB} MB）…` : '正在识别…'}</p>
                </>
              ) : (
                <>
                  <Icon name="sigma" size={22} />
                  <p>{file ? '点击「识别公式」' : '先放入一张公式图片'}</p>
                  <span>结果可以直接编辑，预览实时更新</span>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
