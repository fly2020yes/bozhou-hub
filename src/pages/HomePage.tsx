import { useMemo, useRef, useState } from 'react';
import { MODULES, SECTIONS, modulesIn } from '../app/modules';
import { Icon } from '../components/Icon';
import { EmptyState, PageHeader, SectionTitle } from '../components/ui';
import { CATEGORIES } from '../data/tools';
import { LOCAL_TOOLS, TOOLBOX_CATEGORIES } from '../toolbox/registry';
import type { CategoryId, NavigateFn, ToolItem } from '../types/hub';

interface HomePageProps {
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
  return props.activeCat === 'all' ? <Overview {...props} /> : <Collection {...props} />;
}

/* ============================== 概览 ============================== */

function Overview({ tools, showPrivate, pinnedIds, onNavigate }: HomePageProps) {
  const pool = showPrivate ? tools : tools.filter((t) => !t.priv);
  const pinned = pinnedIds.map((id) => pool.find((t) => t.id === id)).filter(Boolean) as ToolItem[];
  const liveCount = MODULES.filter((m) => m.status !== 'soon').length;
  const soonCount = MODULES.length - liveCount;
  const featured = FEATURED_TOOLS.map((id) => LOCAL_TOOLS.find((t) => t.id === id)).filter(Boolean);
  const toolPicks = (featured.length >= 6 ? featured : LOCAL_TOOLS.slice(0, 8)) as typeof LOCAL_TOOLS;

  const openItem = (item: ToolItem) => {
    if (item.route) onNavigate(item.route, undefined, item.subToolId);
    else if (item.url) window.open(item.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <section className="hero">
        <div className="hero-main">
          <div className="hero-eyebrow">{greeting()}，欢迎回到泊舟</div>
          <h1 className="hero-title">你的个人工具港湾</h1>
          <p className="hero-desc">
            本地优先的开发工具、AI 能力与日常资讯，集中在一个安静、可靠的地方。所有本地工具都在浏览器内运行，数据不出本机。
          </p>
          <div className="hero-actions">
            <button type="button" className="bz-btn bz-btn--primary bz-btn--lg" onClick={() => onNavigate('toolbox')}>
              <Icon name="toolbox" size={16} />
              打开本地工具箱
            </button>
            <button
              type="button"
              className="bz-btn bz-btn--lg"
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            >
              <Icon name="search" size={16} />
              搜索一切
              <span className="bz-kbd">⌘K</span>
            </button>
          </div>
        </div>
        <dl className="hero-stats">
          <div>
            <dt>本地工具</dt>
            <dd className="bz-num">{LOCAL_TOOLS.length}</dd>
            <span>覆盖 {TOOLBOX_CATEGORIES.length} 个分类</span>
          </div>
          <div>
            <dt>已上线模块</dt>
            <dd className="bz-num">{liveCount}</dd>
            <span>{soonCount} 个规划中</span>
          </div>
          <div>
            <dt>收藏入口</dt>
            <dd className="bz-num">{pool.length}</dd>
            <span>{pinned.length} 个已置顶</span>
          </div>
        </dl>
      </section>

      {pinned.length > 0 && (
        <section className="home-sec">
          <SectionTitle title="置顶" extra={<span className="muted-sm">在收藏夹中点星标可置顶</span>} />
          <div className="pin-row">
            {pinned.map((t) => (
              <button key={t.id} type="button" className="pin-chip" onClick={() => openItem(t)}>
                <span className="mono-tile">{t.ic}</span>
                <span className="pin-name">{t.name}</span>
                <Icon name={t.url ? 'external' : 'arrow'} size={14} className="pin-go" />
              </button>
            ))}
          </div>
        </section>
      )}

      {SECTIONS.map((sec) => (
        <section className="home-sec" key={sec.id}>
          <SectionTitle
            title={
              <>
                {sec.label}
                <span className="sec-en">{sec.en}</span>
              </>
            }
            extra={<span className="muted-sm">{sec.desc}</span>}
          />
          <div className="mod-grid">
            {modulesIn(sec.id).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`mod-card${m.status === 'soon' ? ' is-soon' : ''}`}
                onClick={() => onNavigate(m.id)}
              >
                <div className="mod-card-top">
                  <span className={`tone-tile tone-${sec.tone}`}>
                    <Icon name={m.icon} size={18} />
                  </span>
                  {m.status === 'soon' ? (
                    <span className="bz-badge is-soon">规划中</span>
                  ) : m.meta ? (
                    <span className="bz-badge">{m.meta}</span>
                  ) : (
                    <Icon name="arrow" size={15} className="mod-go" />
                  )}
                </div>
                <strong>{m.title}</strong>
                <p>{m.desc}</p>
              </button>
            ))}
          </div>

          {sec.id === 'tools' && (
            <div className="quick-tools">
              <span className="quick-label">常用本地工具</span>
              {toolPicks.map((t) => (
                <button key={t.id} type="button" className="quick-chip" onClick={() => onNavigate('toolbox', undefined, t.id)}>
                  <b>{t.ic}</b>
                  {t.name}
                </button>
              ))}
              <button type="button" className="quick-chip is-more" onClick={() => onNavigate('toolbox')}>
                全部 {LOCAL_TOOLS.length} 项
                <Icon name="arrow" size={13} />
              </button>
            </div>
          )}
        </section>
      ))}

      <section className="home-sec">
        <SectionTitle
          title={
            <>
              收藏夹<span className="sec-en">Library</span>
            </>
          }
          extra={<span className="muted-sm">常用站点与外部资源</span>}
        />
        <div className="lib-grid">
          {CATEGORIES.filter((c) => c.id !== 'all' && (showPrivate || !c.privateOnly)).map((c) => {
            const items = pool.filter((t) => t.cat === c.id);
            return (
              <button key={c.id} type="button" className="lib-card" onClick={() => onNavigate('home', c.id)}>
                <div className="lib-head">
                  <strong>{c.label}</strong>
                  <span className="bz-num">{items.length}</span>
                </div>
                <div className="lib-tiles">
                  {items.slice(0, 5).map((t) => (
                    <span key={t.id} className="mono-tile sm" title={t.name}>
                      {t.ic}
                    </span>
                  ))}
                </div>
              </button>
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
      .filter((t) => t.cat === activeCat)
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
        eyebrow="收藏夹"
        title={cat.label}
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
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`在「${cat.label}」中筛选`} />
        </div>
        <div className="seg">
          {CATEGORIES.filter((c) => c.id !== 'all' && (showPrivate || !c.privateOnly)).map((c) => (
            <button key={c.id} type="button" className={c.id === activeCat ? 'on' : ''} onClick={() => onSelectCat(c.id)}>
              {c.label}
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
