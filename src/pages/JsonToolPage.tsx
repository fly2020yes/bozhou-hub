import { useMemo, useState } from 'react';
import type { RouteId } from '../types/hub';

interface JsonToolPageProps {
  onNavigate: (route: RouteId) => void;
  onToast: (msg: string) => void;
}

const SAMPLE_JSON = `{
  "studio": "泊舟软件开发工作室",
  "slogan": "以码为舟 · 以心为灯",
  "theme": {
    "name": "墨夜青瓷",
    "version": "1.0",
    "tokens": ["#061226", "#34e0c8", "#f3a640"]
  },
  "modules": [
    { "id": "jianpu", "enabled": true, "latencyMs": 12 },
    { "id": "games", "enabled": true, "latencyMs": 4 }
  ]
}`;

function inferTsType(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]';
    const elemType = inferTsType(value[0], indent);
    return elemType.includes('\n') ? `Array<${elemType}>` : `${elemType}[]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return 'Record<string, unknown>';
    const lines = entries.map(
      ([k, v]) => `${pad}  ${/^[a-zA-Z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${inferTsType(v, indent + 1)};`
    );
    return `{\n${lines.join('\n')}\n${pad}}`;
  }
  return typeof value;
}

export function JsonToolPage({ onNavigate, onToast }: JsonToolPageProps) {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<'pretty' | 'minify' | 'ts'>('pretty');
  const [indentSize, setIndentSize] = useState(2);

  const result = useMemo(() => {
    try {
      const parsed = JSON.parse(input);
      if (mode === 'minify') {
        return { ok: true as const, output: JSON.stringify(parsed), keys: Object.keys(parsed ?? {}).length };
      }
      if (mode === 'ts') {
        const body = inferTsType(parsed, 0);
        const output = body.startsWith('{') ? `export interface RootObject ${body}` : `export type RootType = ${body};`;
        return { ok: true as const, output, keys: Object.keys(parsed ?? {}).length };
      }
      return {
        ok: true as const,
        output: JSON.stringify(parsed, null, indentSize),
        keys: typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 0
      };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'JSON 解析失败'
      };
    }
  }, [input, mode, indentSize]);

  const handleCopy = async () => {
    if (!result.ok) {
      onToast('当前 JSON 有语法错误，请修正后再复制');
      return;
    }
    try {
      await navigator.clipboard.writeText(result.output);
      onToast('已复制输出结果到剪贴板');
    } catch {
      onToast('复制失败，请手动选中右侧文本复制');
    }
  };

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
            <span>常用效率</span>
            <i>/</i>
            <span>JSON 格式化</span>
          </div>
          <h1 className="bz-h1">
            JSON 格式化与 TS 生成 <em>JSON TOOL</em>
          </h1>
          <div className="bz-sub">
            纯本地浏览器运算，零数据上传，支持美化、压缩与 TypeScript 接口自动推导
          </div>
        </div>

        <div className="bz-header-r">
          <button type="button" className="bz-btn" onClick={() => setInput(SAMPLE_JSON)}>
            载入示例
          </button>
          <button type="button" className="bz-btn" onClick={() => setInput('')}>
            清空
          </button>
          <button type="button" className="bz-btn bz-btn--primary" onClick={handleCopy}>
            复制结果
          </button>
        </div>
      </header>

      <div className="bz-toolbar">
        <div className="bz-tabs">
          <button
            type="button"
            className={mode === 'pretty' ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setMode('pretty')}
          >
            格式化美化
          </button>
          <button
            type="button"
            className={mode === 'minify' ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setMode('minify')}
          >
            单行压缩
          </button>
          <button
            type="button"
            className={mode === 'ts' ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setMode('ts')}
          >
            生成 TypeScript 类型
          </button>
        </div>

        {mode === 'pretty' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="bz-muted">缩进空格</span>
            <select
              className="bz-select"
              value={indentSize}
              onChange={(e) => setIndentSize(Number(e.target.value))}
            >
              <option value={2}>2 空格</option>
              <option value={4}>4 空格</option>
            </select>
          </div>
        )}
      </div>

      <section className="bz-split">
        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">输入原始 JSON</h2>
            <span>{input.length} CHARS</span>
          </div>
          <textarea
            className="bz-textarea"
            style={{ minHeight: 380 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="在此粘贴任意 JSON 字符串…"
          />
        </div>

        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">输出结果</h2>
            {result.ok ? (
              <span style={{ color: 'var(--bz-jade)' }}>VALID · {result.output.length} CHARS</span>
            ) : (
              <span style={{ color: 'var(--bz-err)' }}>SYNTAX ERROR</span>
            )}
          </div>
          {result.ok ? (
            <pre className="bz-code-pre">{result.output}</pre>
          ) : (
            <div className="bz-banner" style={{ borderColor: '#f2667a55' }}>
              <span className="bz-dot bz-dot--err" />
              <span style={{ fontSize: 13, color: 'var(--bz-err)' }}>{result.error}</span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
