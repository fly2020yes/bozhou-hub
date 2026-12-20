import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/ui';
import {
  LOCAL_TOOLS,
  TOOLBOX_CATEGORIES,
  findLocalTool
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
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialToolId) setActiveId(findLocalTool(initialToolId).id);
  }, [initialToolId]);

  const activeTool = useMemo(() => findLocalTool(activeId), [activeId]);
  const activeCat = TOOLBOX_CATEGORIES.find((c) => c.id === activeTool.cat);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLBOX_CATEGORIES.map((c) => ({
      cat: c,
      tools: LOCAL_TOOLS.filter(
        (t) => t.cat === c.id && (!q || `${t.name} ${t.desc} ${t.keywords} ${t.id}`.toLowerCase().includes(q))
      )
    })).filter((g) => g.tools.length > 0);
  }, [query]);

  const selectTool = (id: string) => {
    setActiveId(id);
    onSelectTool?.(id);
    document.querySelector('.tb-stage')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
      <PageHeader moduleId="toolbox" desc={`${LOCAL_TOOLS.length} 项纯浏览器工具，按需加载，文件与数据只在本机内存中处理`} />

      <div className="tb-layout">
        <aside className="tb-rail" aria-label="本地工具列表">
          <div className="tb-rail-search">
            <div className="bz-input">
              <Icon name="search" size={15} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="筛选工具" />
              {query && (
                <button type="button" className="icon-btn sm" onClick={() => setQuery('')} aria-label="清空">
                  <Icon name="x" size={13} />
                </button>
              )}
            </div>
          </div>
          <div className="tb-rail-list">
            {groups.length === 0 && <div className="tb-rail-empty">没有匹配「{query}」的工具</div>}
            {groups.map((g) => (
              <div key={g.cat.id} className="tb-group">
                <div className="tb-group-hd">
                  <span>{g.cat.label}</span>
                  <em className="bz-num">{g.tools.length}</em>
                </div>
                {g.tools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className={`tb-tool-item${tool.id === activeTool.id ? ' on' : ''}`}
                    onClick={() => selectTool(tool.id)}
                    title={tool.desc}
                  >
                    <span className="tb-tool-ic">{tool.ic}</span>
                    <span className="tb-tool-name">{tool.name}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <section className="tb-stage">
          <header className="tb-stage-hd">
            <span className="tb-tool-ic tb-tool-ic--lg">{activeTool.ic}</span>
            <div className="tb-stage-txt">
              <div className="tb-stage-cat">{activeCat?.label}</div>
              <h2>{activeTool.name}</h2>
              <p>{activeTool.desc}</p>
            </div>
            <span className="bz-badge is-ok">
              <Icon name="shield" size={12} />
              本地运行
            </span>
          </header>
          <div className="tb-stage-body">
            <Suspense fallback={<div className="page-loading"><span className="spinner" />正在加载工具…</div>}>
              {renderPanel()}
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}
