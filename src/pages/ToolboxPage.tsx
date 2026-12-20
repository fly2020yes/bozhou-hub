import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  LOCAL_TOOLS,
  TOOLBOX_CATEGORIES,
  findLocalTool,
  type ToolboxCategoryId
} from '../toolbox/registry';

const DevToolsPanel = lazy(() => import('../toolbox/panels/DevTools'));
const CryptoToolsPanel = lazy(() => import('../toolbox/panels/CryptoTools'));
const TextDocToolsPanel = lazy(() => import('../toolbox/panels/TextDocTools'));
const ImageDesignToolsPanel = lazy(() => import('../toolbox/panels/ImageDesignTools'));
const CalcToolsPanel = lazy(() => import('../toolbox/panels/CalcTools'));
const LifeMusicToolsPanel = lazy(() => import('../toolbox/panels/LifeMusicTools'));
const ReferenceToolsPanel = lazy(() => import('../toolbox/panels/ReferenceTools'));

interface ToolboxPageProps {
  initialToolId?: string;
  onSelectTool?: (toolId: string) => void;
}

export function ToolboxPage({ initialToolId, onSelectTool }: ToolboxPageProps) {
  const [activeId, setActiveId] = useState<string>(() => findLocalTool(initialToolId).id);
  const [cat, setCat] = useState<'all' | ToolboxCategoryId>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialToolId) {
      const found = findLocalTool(initialToolId);
      setActiveId(found.id);
    }
  }, [initialToolId]);

  const activeTool = useMemo(() => findLocalTool(activeId), [activeId]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LOCAL_TOOLS.filter((t) => {
      if (!q && cat !== 'all' && t.cat !== cat) return false;
      if (!q) return true;
      return `${t.name} ${t.desc} ${t.keywords} ${t.id}`.toLowerCase().includes(q);
    });
  }, [cat, query]);

  const selectTool = (id: string) => {
    setActiveId(id);
    onSelectTool?.(id);
  };

  const renderPanel = () => {
    switch (activeTool.cat) {
      case 'dev': return <DevToolsPanel toolId={activeTool.id} />;
      case 'crypto': return <CryptoToolsPanel toolId={activeTool.id} />;
      case 'text': return <TextDocToolsPanel toolId={activeTool.id} />;
      case 'image': return <ImageDesignToolsPanel toolId={activeTool.id} />;
      case 'calc': return <CalcToolsPanel toolId={activeTool.id} />;
      case 'life': return <LifeMusicToolsPanel toolId={activeTool.id} />;
      case 'ref': return <ReferenceToolsPanel toolId={activeTool.id} />;
    }
  };

  return (
    <div className="tb-page">
      <div className="tb-head">
        <div>
          <h1 className="bz-h1" style={{ fontSize: 24 }}>全能本地工具箱</h1>
          <p className="tb-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            收录 {LOCAL_TOOLS.length} 项纯浏览器离线工具（对标 tool.lu 全量可本地化能力）· 文件与数据仅在本机内存处理
          </p>
        </div>
        <div className="tb-search-wrap">
          <input
            className="bz-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索工具：正则 / PDF / 二维码 / 个税 / 节拍器 / 元素周期表…"
          />
        </div>
      </div>

      <div className="tb-tabs">
        <button
          className={`tb-tab ${cat === 'all' ? 'on' : ''}`}
          onClick={() => setCat('all')}
        >
          全部 <em>{LOCAL_TOOLS.length}</em>
        </button>
        {TOOLBOX_CATEGORIES.map((c) => {
          const count = LOCAL_TOOLS.filter((t) => t.cat === c.id).length;
          return (
            <button
              key={c.id}
              className={`tb-tab ${cat === c.id ? 'on' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {c.short} <em>{count}</em>
            </button>
          );
        })}
      </div>

      <div className="tb-layout">
        <aside className="tb-list-rail" aria-label="本地工具列表">
          {filteredTools.length === 0 ? (
            <div className="tb-muted" style={{ padding: 14, fontSize: 13 }}>未找到匹配工具</div>
          ) : (
            filteredTools.map((tool) => (
              <button
                key={tool.id}
                className={`tb-tool-item ${tool.id === activeTool.id ? 'on' : ''}`}
                onClick={() => selectTool(tool.id)}
              >
                <span className="tb-tool-ic bz-mono">{tool.ic}</span>
                <span className="tb-tool-meta">
                  <strong>{tool.name}</strong>
                  <small>{tool.desc}</small>
                </span>
              </button>
            ))
          )}
        </aside>

        <section className="bz-panel tb-stage">
          <header className="tb-stage-hd">
            <div className="tb-row">
              <span className="tb-tool-ic tb-tool-ic--lg bz-mono">{activeTool.ic}</span>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{activeTool.name}</h2>
                <p className="tb-muted" style={{ margin: '3px 0 0', fontSize: 13 }}>{activeTool.desc}</p>
              </div>
            </div>
            <span className="bz-tag bz-tag--jade">100% 本地运行</span>
          </header>

          <Suspense fallback={<div className="tb-muted" style={{ padding: 24 }}>正在加载本地工具模块…</div>}>
            {renderPanel()}
          </Suspense>
        </section>
      </div>
    </div>
  );
}
