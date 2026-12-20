import { Suspense, lazy, useEffect, type CSSProperties } from 'react';
import { findTool, findToolCat, toolsIn, type ToolEntry } from '../app/catalog';
import { recentStore, useFavTools, useRecentTools } from '../app/store';
import { Icon } from '../components/Icon';
import { PageHeader, Panel } from '../components/ui';
import type { PageProps } from '../types/hub';
import { ToolRow } from './ToolsPage';

const PANELS = {
  dev: lazy(() => import('../toolbox/panels/DevTools')),
  crypto: lazy(() => import('../toolbox/panels/CryptoTools')),
  text: lazy(() => import('../toolbox/panels/TextDocTools')),
  image: lazy(() => import('../toolbox/panels/ImageDesignTools')),
  calc: lazy(() => import('../toolbox/panels/CalcTools')),
  life: lazy(() => import('../toolbox/panels/LifeMusicTools')),
  ref: lazy(() => import('../toolbox/panels/ReferenceTools'))
};

const Loading = ({ text = '正在加载工具…' }: { text?: string }) => (
  <div className="page-loading">
    <span className="spinner" />
    {text}
  </div>
);

interface Props extends PageProps {
  toolId?: string;
}

/** 统一的工具详情页：页头 + 工具区 + 右栏（关于 / 同类工具 / 最近使用） */
export function ToolPage({ toolId, onNavigate, onToast }: Props) {
  const tool = findTool(toolId);

  useEffect(() => {
    if (tool && tool.status === 'live') recentStore.push(tool.id);
  }, [tool]);

  if (!tool) {
    return (
      <>
        <PageHeader icon="grid" eyebrow="工具" title="没有找到这个工具" desc="它可能已更名或下线。" />
        <a className="bz-btn bz-btn--primary" href="#/tools">浏览全部工具</a>
      </>
    );
  }

  // 拥有完整独立页面的工具：页面自带页头与布局
  if (tool.status === 'live' && tool.page && tool.layout !== 'stage') {
    const Page = tool.page;
    return (
      <>
        <Suspense fallback={<Loading />}>
          <Page onNavigate={onNavigate} onToast={onToast} />
        </Suspense>
        <Related tool={tool} horizontal />
      </>
    );
  }

  const Panel_ = tool.panel ? PANELS[tool.panel] : undefined;
  const StagePage = tool.status === 'live' && tool.layout === 'stage' ? tool.page : undefined;

  return (
    <>
      <PageHeader moduleId={tool.id} />
      <div className="tool-layout">
        <div className="tool-main">
          {StagePage ? (
            <section className="tool-stage">
              <Suspense fallback={<Loading />}>
                <StagePage onNavigate={onNavigate} onToast={onToast} />
              </Suspense>
            </section>
          ) : tool.status === 'soon' || !Panel_ ? (
            <Panel className="soon-hero">
              <div className="soon-art" aria-hidden="true">
                <Icon name="sparkles" size={34} strokeWidth={1.4} />
              </div>
              <h2>正在建造中</h2>
              <p>「{tool.name}」已在路线图上。页面框架、分类与搜索入口都已就位，功能上线后会直接出现在这里。</p>
              <div className="soon-actions">
                <a className="bz-btn bz-btn--primary" href={`#/tools/${tool.cat}`}>
                  看看同类工具
                </a>
              </div>
            </Panel>
          ) : (
            <section className="tool-stage">
              <Suspense fallback={<Loading />}>
                <Panel_ toolId={tool.id} />
              </Suspense>
            </section>
          )}
        </div>
        <aside className="tool-rail">
          <About tool={tool} />
          <Related tool={tool} />
          <Recent current={tool.id} />
        </aside>
      </div>
    </>
  );
}

function About({ tool }: { tool: ToolEntry }) {
  const cat = findToolCat(tool.cat)!;
  const isCloud = tool.runtime === 'cloud';
  return (
    <Panel title="关于">
      <dl className="kv-list">
        <div>
          <dt>分类</dt>
          <dd>
            <a href={`#/tools/${cat.id}`}>{cat.label}</a>
          </dd>
        </div>
        <div>
          <dt>运行方式</dt>
          <dd>{isCloud ? '云端 AI 模型' : tool.kind === 'ai' ? '浏览器本地 · AI 模型' : '浏览器本地'}</dd>
        </div>
        <div>
          <dt>数据</dt>
          <dd className={isCloud ? '' : 'is-ok'}>
            {!isCloud && <Icon name="shield" size={13} />}
            {isCloud ? '处理时上传，完成后删除' : '不离开本机'}
          </dd>
        </div>
        <div>
          <dt>状态</dt>
          <dd>{tool.status === 'soon' ? '规划中' : '可用'}</dd>
        </div>
        {tool.credit?.map((c) => (
          <div key={c.url}>
            <dt>开源</dt>
            <dd>
              <a href={c.url} target="_blank" rel="noopener noreferrer">{c.label}</a>
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function Related({ tool, horizontal }: { tool: ToolEntry; horizontal?: boolean }) {
  const favs = useFavTools();
  const cat = findToolCat(tool.cat)!;
  const list = toolsIn(tool.cat).filter((t) => t.id !== tool.id).slice(0, horizontal ? 6 : 7);
  if (list.length === 0) return null;
  return (
    <Panel
      title={horizontal ? `更多${cat.label}工具` : '同类工具'}
      extra={
        <a href={`#/tools/${cat.id}`} className="panel-link">
          全部 {toolsIn(tool.cat).length} 项
        </a>
      }
      className={horizontal ? 'related-wide' : 'related'}
    >
      <div className={horizontal ? 'tool-list' : 'rail-list'} style={{ '--t': cat.color } as CSSProperties}>
        {list.map((t) => (
          <ToolRow key={t.id} tool={t} color={cat.color} fav={favs.includes(t.id)} compact={!horizontal} />
        ))}
      </div>
    </Panel>
  );
}

function Recent({ current }: { current: string }) {
  const recent = useRecentTools()
    .filter((id) => id !== current)
    .map((id) => findTool(id))
    .filter(Boolean)
    .slice(0, 5) as ToolEntry[];
  const favs = useFavTools();
  if (recent.length === 0) return null;
  return (
    <Panel title="最近使用">
      <div className="rail-list">
        {recent.map((t) => (
          <ToolRow key={t.id} tool={t} color={findToolCat(t.cat)!.color} fav={favs.includes(t.id)} compact />
        ))}
      </div>
    </Panel>
  );
}
