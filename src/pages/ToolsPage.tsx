import { useMemo, useState, type CSSProperties } from 'react';
import { TOOL_CATS, TOOLS, findToolCat, toolsIn, type ToolCatId, type ToolEntry } from '../app/catalog';
import { favStore, useFavTools } from '../app/store';
import { Icon } from '../components/Icon';
import { EmptyState, PageHeader, ToolGlyph } from '../components/ui';

type KindFilter = 'all' | 'local' | 'ai' | 'fav';

interface Props {
  cat?: string;
}

export function ToolsPage({ cat }: Props) {
  const activeCat = findToolCat(cat);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const favs = useFavTools();

  const match = (t: ToolEntry) => {
    const q = query.trim().toLowerCase();
    if (kind === 'local' && t.kind === 'ai') return false;
    if (kind === 'ai' && t.kind !== 'ai') return false;
    if (kind === 'fav' && !favs.includes(t.id)) return false;
    return !q || `${t.name} ${t.desc} ${t.keywords} ${t.id}`.toLowerCase().includes(q);
  };

  const groups = useMemo(
    () =>
      (activeCat ? [activeCat] : TOOL_CATS)
        .map((c) => ({ cat: c, tools: toolsIn(c.id).filter(match) }))
        .filter((g) => g.tools.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCat, query, kind, favs]
  );
  const total = groups.reduce((n, g) => n + g.tools.length, 0);
  const aiCount = TOOLS.filter((t) => t.kind === 'ai').length;
  const scope = activeCat ? toolsIn(activeCat.id) : TOOLS;

  return (
    <>
      <PageHeader
        icon={activeCat ? activeCat.icon : 'grid'}
        eyebrow={activeCat ? <a href="#/tools" className="pg-eyebrow-link">全部工具</a> : '工具'}
        title={activeCat ? activeCat.label : '全部工具'}
        desc={
          activeCat
            ? `${activeCat.desc}，共 ${scope.length} 项`
            : `${TOOLS.length} 项工具，按处理对象分为 ${TOOL_CATS.length} 类。本地工具在浏览器内运行，AI 工具标注为 AI。`
        }
      />

      <nav className="cat-tabs" aria-label="工具分类">
        <a href="#/tools" className={!activeCat ? 'on' : ''}>
          全部<em>{TOOLS.length}</em>
        </a>
        {TOOL_CATS.map((c) => (
          <a key={c.id} href={`#/tools/${c.id}`} className={activeCat?.id === c.id ? 'on' : ''}>
            {c.label}
            <em>{toolsIn(c.id).length}</em>
          </a>
        ))}
      </nav>

      <div className="list-toolbar">
        <div className="bz-input list-filter">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={activeCat ? `在「${activeCat.label}」中筛选` : '筛选工具'} />
          {query && (
            <button type="button" className="icon-btn sm" onClick={() => setQuery('')} aria-label="清空">
              <Icon name="x" size={13} />
            </button>
          )}
        </div>
        <div className="seg">
          {(
            [
              ['all', '全部'],
              ['local', '本地'],
              ['ai', `AI · ${aiCount}`],
              ['fav', `已收藏 · ${favs.length}`]
            ] as [KindFilter, string][]
          ).map(([k, l]) => (
            <button key={k} type="button" className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {total === 0 ? (
        <EmptyState
          icon={kind === 'fav' ? 'star' : 'search'}
          title={kind === 'fav' && !query ? '还没有收藏的工具' : '没有找到匹配的工具'}
          desc={kind === 'fav' && !query ? '在工具上点星标即可收藏，收藏会出现在概览页。' : '换个关键词，或切换到「全部」。'}
          action={
            <button type="button" className="bz-btn" onClick={() => { setQuery(''); setKind('all'); }}>
              清除筛选
            </button>
          }
        />
      ) : (
        groups.map((g) => (
          <section key={g.cat.id} className="tool-group">
            {!activeCat && (
              <header className="tool-group-hd">
                <span className="cat-ic" style={{ '--t': g.cat.color } as CSSProperties}>
                  <Icon name={g.cat.icon} size={15} />
                </span>
                <h2>{g.cat.label}</h2>
                <span className="tool-group-count bz-num">{g.tools.length}</span>
                <span className="tool-group-desc">{g.cat.desc}</span>
                <a href={`#/tools/${g.cat.id}`} className="tool-group-more">
                  查看分类 <Icon name="chevron" size={13} />
                </a>
              </header>
            )}
            <div className="tool-list">
              {g.tools.map((t) => (
                <ToolRow key={t.id} tool={t} color={g.cat.color} fav={favs.includes(t.id)} />
              ))}
            </div>
          </section>
        ))
      )}
    </>
  );
}

export function ToolRow({ tool, color, fav, compact }: { tool: ToolEntry; color: string; fav: boolean; compact?: boolean }) {
  return (
    <a href={`#/t/${tool.id}`} className={`tool-row${tool.status === 'soon' ? ' is-soon' : ''}${compact ? ' is-compact' : ''}`}>
      <ToolGlyph ic={tool.ic} color={color} />
      <span className="tool-row-txt">
        <span className="tool-row-name">
          {tool.name}
          {tool.kind === 'ai' && <i className="tag-ai">AI</i>}
          {tool.isNew && <i className="tag-new">NEW</i>}
          {tool.status === 'soon' && <i className="tag-soon">规划中</i>}
        </span>
        {!compact && <span className="tool-row-desc">{tool.desc}</span>}
      </span>
      <button
        type="button"
        className={`tool-row-fav${fav ? ' is-on' : ''}`}
        title={fav ? '取消收藏' : '收藏'}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          favStore.toggle(tool.id);
        }}
      >
        <Icon name="star" size={14} />
      </button>
    </a>
  );
}

export type { ToolCatId };
