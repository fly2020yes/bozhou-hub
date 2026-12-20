import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { TOOL_CATS, TOOLS, findTool, findToolCat, toolsIn, type ToolEntry } from '../app/catalog';
import { MODULES, SECTIONS, modulesIn } from '../app/modules';
import { useFavTools, useRecentTools } from '../app/store';
import { Icon } from '../components/Icon';
import { EmptyState, PageHeader, SectionTitle, ToolGlyph } from '../components/ui';
import { ToolRow } from './ToolsPage';
import { CATEGORIES } from '../data/tools';
import type { CategoryId, NavigateFn, ToolItem } from '../types/hub';

interface HomePageProps {
  view: 'overview' | 'library';
  activeCat: CategoryId;
  showPrivate: boolean;
  tools: ToolItem[];
  pinnedIds: string[];
  onSelectCat: (cat: CategoryId) => void;
  onNavigate: NavigateFn;
  onTogglePin: (id: string) => void;
  onAddTool: (item: ToolItem) => void;
  onRemoveCustomTool: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onToast: (msg: string) => void;
}

const CAT_LABELS: Record<Exclude<CategoryId, 'all'>, string> = {
  common: '常用效率',
  media: '简谱与媒体',
  netdisk: '网盘与下载',
  deals: '常见羊毛',
  games: '网页小游戏',
  private: '私藏资源'
};

const FEATURED_TOOLS = ['regex', 'timestamp', 'diff', 'pdf-tools', 'qrcode', 'img-convert', 'filehash', 'color'];

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function HomePage(props: HomePageProps) {
  return props.view === 'overview' ? <Overview {...props} /> : <Collection {...props} />;
}

/* ============================== 概览 ============================== */

function Overview({ tools, showPrivate, onNavigate }: HomePageProps) {
  const pool = showPrivate ? tools : tools.filter((t) => !t.priv);
  const favs = useFavTools();
  const recents = useRecentTools();
  const liveTools = TOOLS.filter((t) => t.status === 'live').length;
  const soonTools = TOOLS.filter((t) => t.status === 'soon');
  const soonModules = MODULES.filter((m) => m.status === 'soon');

  const pick = (ids: string[]) => ids.map((id) => findTool(id)).filter(Boolean) as ToolEntry[];
  const recentTools = pick(recents).slice(0, 6);
  const favTools = pick(favs).slice(0, 6);
  const starter = pick(FEATURED_TOOLS);
  const quick = recentTools.length ? recentTools : starter.slice(0, 6);

  return (
    <>
      <section className="hero">
        <div className="hero-main">
          <div className="hero-eyebrow">{greeting()}，欢迎回到泊舟</div>
          <h1 className="hero-title">你的个人工具港湾</h1>
          <p className="hero-desc">
            {TOOLS.length} 项工具按处理对象分为 {TOOL_CATS.length} 类，本地工具在浏览器内运行，数据不出本机。按 ⌘K 可以随时找到任何工具。
          </p>
          <div className="hero-actions">
            <a className="bz-btn bz-btn--primary bz-btn--lg" href="#/tools">
              <Icon name="grid" size={16} />
              浏览全部工具
            </a>
            <button
              type="button"
              className="bz-btn bz-btn--lg"
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            >
              <Icon name="search" size={16} />
              搜索
              <span className="bz-kbd">⌘K</span>
            </button>
          </div>
        </div>
        <dl className="hero-stats">
          <div>
            <dt>可用工具</dt>
            <dd className="bz-num">{liveTools}</dd>
            <span>{soonTools.length} 项 AI 工具规划中</span>
          </div>
          <div>
            <dt>工具分类</dt>
            <dd className="bz-num">{TOOL_CATS.length}</dd>
            <span>按处理对象划分</span>
          </div>
          <div>
            <dt>收藏</dt>
            <dd className="bz-num">{favs.length + pool.length}</dd>
            <span>{favs.length} 个工具 · {pool.length} 个网址</span>
          </div>
        </dl>
      </section>

      <div className="home-split">
        <section className="home-sec">
          <SectionTitle
            title={recentTools.length ? '最近使用' : '从这里开始'}
            extra={<a href="#/tools" className="sec-link">全部工具 <Icon name="chevron" size={13} /></a>}
          />
          <div className="tool-list is-2col">
            {quick.map((t) => (
              <ToolRow key={t.id} tool={t} color={findToolCat(t.cat)!.color} fav={favs.includes(t.id)} />
            ))}
          </div>
        </section>
        <section className="home-sec">
          <SectionTitle title="收藏的工具" extra={<span className="muted-sm">{favTools.length ? '点星标可取消' : ''}</span>} />
          {favTools.length ? (
            <div className="tool-list is-1col">
              {favTools.map((t) => (
                <ToolRow key={t.id} tool={t} color={findToolCat(t.cat)!.color} fav compact />
              ))}
            </div>
          ) : (
            <div className="hint-box">
              <Icon name="star" size={16} />
              <span>在任意工具上点星标，它会出现在这里。</span>
            </div>
          )}
        </section>
      </div>

      <section className="home-sec">
        <SectionTitle
          title={<>工具分类<span className="sec-en">Categories</span></>}
          extra={<span className="muted-sm">AI 工具按处理对象归入各分类</span>}
        />
        <div className="cat-grid">
          {TOOL_CATS.map((c) => {
            const list = toolsIn(c.id);
            const ai = list.filter((t) => t.kind === 'ai').length;
            return (
              <a key={c.id} href={`#/tools/${c.id}`} className="cat-card" style={{ '--t': c.color } as CSSProperties}>
                <div className="cat-card-hd">
                  <span className="cat-ic is-lg">
                    <Icon name={c.icon} size={18} />
                  </span>
                  <div>
                    <strong>{c.label}</strong>
                    <span>
                      {list.length} 项{ai ? ` · ${ai} 项 AI` : ''}
                    </span>
                  </div>
                  <Icon name="chevron" size={15} className="cat-go" />
                </div>
                <p>{list.filter((t) => t.status === 'live').slice(0, 4).map((t) => t.name.replace(/\s*[(（].*$/, '')).join(' · ')}</p>
              </a>
            );
          })}
        </div>
      </section>

      {SECTIONS.map((sec) => (
        <section className="home-sec" key={sec.id}>
          <SectionTitle
            title={<>{sec.label}<span className="sec-en">{sec.en}</span></>}
            extra={<span className="muted-sm">{sec.desc}</span>}
          />
          <div className="mod-grid">
            {modulesIn(sec.id).map((m) => (
              <button key={m.id} type="button" className={`mod-card${m.status === 'soon' ? ' is-soon' : ''}`} onClick={() => onNavigate(m.id)}>
                <div className="mod-card-top">
                  <span className={`tone-tile tone-${sec.tone}`}>
                    <Icon name={m.icon} size={18} />
                  </span>
                  {m.status === 'soon' ? <span className="bz-badge is-soon">规划中</span> : <Icon name="arrow" size={15} className="mod-go" />}
                </div>
                <strong>{m.title}</strong>
                <p>{m.desc}</p>
              </button>
            ))}
          </div>
        </section>
      ))}

      <section className="home-sec">
        <SectionTitle title={<>路线图<span className="sec-en">Roadmap</span></>} extra={<span className="muted-sm">已在导航中占位，上线后自动出现</span>} />
        <div className="roadmap">
          {soonTools.map((t) => (
            <a key={t.id} href={`#/t/${t.id}`} className="road-chip">
              <ToolGlyph ic={t.ic} color={findToolCat(t.cat)!.color} size="sm" />
              {t.name}
              <i className="tag-ai">AI</i>
            </a>
          ))}
          {soonModules.map((m) => (
            <a key={m.id} href={`#/${m.id}`} className="road-chip">
              <span className="road-ic"><Icon name={m.icon} size={13} /></span>
              {m.title}
            </a>
          ))}
        </div>
      </section>

      <section className="home-sec">
        <SectionTitle
          title={<>收藏夹<span className="sec-en">Library</span></>}
          extra={<a href="#/library" className="sec-link">打开收藏夹 <Icon name="chevron" size={13} /></a>}
        />
        <div className="lib-grid">
          {CATEGORIES.filter((c) => c.id !== 'all' && (showPrivate || !c.privateOnly)).map((c) => {
            const items = pool.filter((t) => t.cat === c.id);
            return (
              <a key={c.id} href={`#/library/${c.id}`} className="lib-card">
                <div className="lib-head">
                  <strong>{c.label}</strong>
                  <span className="bz-num">{items.length}</span>
                </div>
                <div className="lib-tiles">
                  {items.slice(0, 6).map((t) => (
                    <span key={t.id} className="mono-tile sm" title={t.name}>
                      {t.ic}
                    </span>
                  ))}
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </>
  );
}

/* ============================== 收藏夹分类 ============================== */

function Collection({
  activeCat,
  showPrivate,
  tools,
  pinnedIds,
  onSelectCat,
  onNavigate,
  onTogglePin,
  onAddTool,
  onRemoveCustomTool,
  onExportBackup,
  onImportBackup,
  onToast
}: HomePageProps) {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIc, setNewIc] = useState('');
  const [newCat, setNewCat] = useState<Exclude<CategoryId, 'all'>>(activeCat === 'all' ? 'common' : activeCat);
  const [newPriv, setNewPriv] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const cat = CATEGORIES.find((c) => c.id === activeCat) ?? CATEGORIES[0];

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = showPrivate ? tools : tools.filter((t) => !t.priv);
    return pool
      .filter((t) => activeCat === 'all' || t.cat === activeCat)
      .filter((t) => !q || `${t.name} ${t.desc} ${t.ic} ${t.url ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id)));
  }, [tools, showPrivate, activeCat, query, pinnedIds]);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const url = newUrl.trim();
    if (!name || !url) {
      onToast('请填写名称与完整链接');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const ic = (newIc.trim() || name.slice(0, 2)).toUpperCase().slice(0, 2);
    const isPriv = newPriv || newCat === 'private';
    onAddTool({
      id: `custom-${Date.now()}`,
      ic,
      name,
      desc: newDesc.trim() || '自定义收藏，保存在当前浏览器。',
      cat: newCat,
      catLabel: CAT_LABELS[newCat],
      badge: isPriv ? 'PRIVATE' : '自建',
      badgeTone: isPriv ? 'info' : 'default',
      priv: isPriv,
      url: normalizedUrl,
      actionText: '打开',
      custom: true
    });
    setNewName('');
    setNewUrl('');
    setNewDesc('');
    setNewIc('');
    setNewPriv(false);
    setModalOpen(false);
  };

  const open = (item: ToolItem) => {
    if (item.route) onNavigate(item.route, undefined, item.subToolId);
    else if (item.url) window.open(item.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <PageHeader
        icon={activeCat === 'private' ? 'lock' : 'bookmark'}
        eyebrow={activeCat === 'all' ? '我的' : <a href="#/library" className="pg-eyebrow-link">收藏夹</a>}
        title={activeCat === 'all' ? '收藏夹' : cat.label}
        desc={`${items.length} 个入口 · 收藏与置顶保存在本机浏览器，可随时导出备份`}
        actions={
          <>
            <button type="button" className="bz-btn" onClick={onExportBackup}>
              <Icon name="download" size={15} />
              导出
            </button>
            <button type="button" className="bz-btn" onClick={() => importRef.current?.click()}>
              <Icon name="upload" size={15} />
              导入
            </button>
            <button type="button" className="bz-btn bz-btn--primary" onClick={() => setModalOpen(true)}>
              <Icon name="plus" size={15} />
              新增收藏
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => typeof reader.result === 'string' && onImportBackup(reader.result);
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </>
        }
      />

      <div className="list-toolbar">
        <div className="bz-input list-filter">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={activeCat === 'all' ? '筛选收藏' : `在「${cat.label}」中筛选`} />
        </div>
        <div className="seg">
          {CATEGORIES.filter((c) => showPrivate || !c.privateOnly).map((c) => (
            <button key={c.id} type="button" className={c.id === activeCat ? 'on' : ''} onClick={() => onSelectCat(c.id)}>
              {c.id === 'all' ? '全部' : c.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="bookmark"
          title={query ? '没有匹配的收藏' : '这个分类还是空的'}
          desc={query ? '换个关键词试试。' : '点「新增收藏」把常用网站放进来。'}
          action={
            <button type="button" className="bz-btn" onClick={() => (query ? setQuery('') : setModalOpen(true))}>
              {query ? '清空筛选' : '新增收藏'}
            </button>
          }
        />
      ) : (
        <div className="bm-grid">
          {items.map((item) => {
            const isPinned = pinnedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="bm-card"
                role="button"
                tabIndex={0}
                onClick={() => open(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') open(item);
                }}
              >
                <span className="mono-tile">{item.ic}</span>
                <div className="bm-body">
                  <div className="bm-title">
                    <strong>{item.name}</strong>
                    {item.priv && <span className="bz-badge is-lamp">私藏</span>}
                    {item.custom && <span className="bz-badge">自建</span>}
                  </div>
                  <p>{item.desc}</p>
                  <span className="bm-meta">
                    <Icon name={item.url ? 'external' : 'arrow'} size={12} />
                    {item.url ? item.url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '站内页面'}
                  </span>
                </div>
                <div className="bm-acts">
                  <button
                    type="button"
                    className={isPinned ? 'icon-btn sm is-on' : 'icon-btn sm'}
                    title={isPinned ? '取消置顶' : '置顶'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(item.id);
                    }}
                  >
                    <Icon name="star" size={14} />
                  </button>
                  {item.custom && (
                    <button
                      type="button"
                      className="icon-btn sm"
                      title="删除"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomTool(item.id);
                      }}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="bz-modal-backdrop" onMouseDown={() => setModalOpen(false)}>
          <div className="bz-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>新增收藏</h2>
              <button type="button" className="icon-btn sm" onClick={() => setModalOpen(false)} aria-label="关闭">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmitNew} className="form-stack">
              <label className="field">
                <span className="bz-label">名称</span>
                <div className="bz-input">
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="例如：Excalidraw 手绘白板" required />
                </div>
              </label>
              <label className="field">
                <span className="bz-label">链接</span>
                <div className="bz-input">
                  <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://excalidraw.com" required />
                </div>
              </label>
              <div className="bz-form-grid">
                <label className="field">
                  <span className="bz-label">分类</span>
                  <select className="bz-select" value={newCat} onChange={(e) => setNewCat(e.target.value as Exclude<CategoryId, 'all'>)}>
                    {Object.entries(CAT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="bz-label">图标字母</span>
                  <div className="bz-input">
                    <input maxLength={2} value={newIc} onChange={(e) => setNewIc(e.target.value)} placeholder="EX" />
                  </div>
                </label>
              </div>
              <label className="field">
                <span className="bz-label">一句话描述（可选）</span>
                <div className="bz-input">
                  <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="它解决什么问题" />
                </div>
              </label>
              <label className="check">
                <input type="checkbox" checked={newPriv || newCat === 'private'} onChange={(e) => setNewPriv(e.target.checked)} />
                <span>设为私藏（关闭「私藏资源」时隐藏）</span>
              </label>
              <div className="modal-foot">
                <button type="button" className="bz-btn" onClick={() => setModalOpen(false)}>
                  取消
                </button>
                <button type="submit" className="bz-btn bz-btn--primary">
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
