import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../data/tools';
import { LOCAL_TOOLS } from '../toolbox/registry';
import type { CategoryId, RouteId, ToolItem } from '../types/hub';

interface HomePageProps {
  activeCat: CategoryId;
  showPrivate: boolean;
  tools: ToolItem[];
  pinnedIds: string[];
  onSelectCat: (cat: CategoryId) => void;
  onNavigate: (route: RouteId, cat?: CategoryId, subToolId?: string) => void;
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

export function HomePage({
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
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIc, setNewIc] = useState('');
  const [newCat, setNewCat] = useState<Exclude<CategoryId, 'all'>>('common');
  const [newPriv, setNewPriv] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setQuery('');
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pool = useMemo(
    () => (showPrivate ? tools : tools.filter((t) => !t.priv)),
    [tools, showPrivate]
  );

  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = pool.filter((t) => {
      if (onlyPinned && !pinnedIds.includes(t.id)) return false;
      if (activeCat !== 'all' && t.cat !== activeCat) return false;
      if (!q) return true;
      return `${t.name} ${t.desc} ${t.ic} ${t.catLabel} ${t.url ?? ''}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      const aPin = pinnedIds.includes(a.id) ? 1 : 0;
      const bPin = pinnedIds.includes(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      return 0;
    });
  }, [pool, activeCat, query, onlyPinned, pinnedIds]);

  const matchedLocalTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return LOCAL_TOOLS.filter((t) =>
      `${t.name} ${t.desc} ${t.keywords} ${t.id}`.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [query]);

  const currentCat = CATEGORIES.find((c) => c.id === activeCat) ?? CATEGORIES[0];

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const url = newUrl.trim();
    if (!name || !url) {
      onToast('请填写工具名称与完整链接');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const ic = (newIc.trim() || name.slice(0, 2)).toUpperCase().slice(0, 2);
    const isPriv = newPriv || newCat === 'private';

    onAddTool({
      id: `custom-${Date.now()}`,
      ic,
      name,
      desc: newDesc.trim() || '自定义收藏入口，保存在当前浏览器本地存储。',
      cat: newCat,
      catLabel: CAT_LABELS[newCat],
      badge: isPriv ? 'PRIVATE' : '自建',
      badgeTone: isPriv ? 'info' : 'default',
      priv: isPriv,
      url: normalizedUrl,
      actionText: '打开外链',
      custom: true
    });

    setNewName('');
    setNewUrl('');
    setNewDesc('');
    setNewIc('');
    setNewCat('common');
    setNewPriv(false);
    setModalOpen(false);
  };

  const badgeClass = (tone?: ToolItem['badgeTone']) => {
    if (tone === 'jade') return 'bz-tag bz-tag--jade';
    if (tone === 'lamp') return 'bz-tag bz-tag--lamp';
    if (tone === 'info') return 'bz-tag bz-tag--info';
    return 'bz-tag';
  };

  return (
    <>
      <header className="bz-header">
        <div>
          <h1 className="bz-h1">{currentCat.label}</h1>
          <div className="bz-sub">
            <span>让技术靠岸，让生活有温度</span>
          </div>
        </div>

        <div className="bz-header-r">
          <div className="bz-input bz-search-wrap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              placeholder="检索工具、简谱、网盘或关键词…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="bz-card-pin"
                onClick={() => setQuery('')}
                title="清空检索"
              >
                ×
              </button>
            )}
            <span className="bz-kbd">⌘K</span>
          </div>

          <button
            type="button"
            className="bz-btn"
            onClick={() => setModalOpen(true)}
          >
            + 新增收藏
          </button>

          <button
            type="button"
            className="bz-btn bz-btn--primary"
            onClick={() => onNavigate('jianpu')}
          >
            打开简谱台
          </button>
        </div>
      </header>

      <div className="bz-toolbar">
        <div className="bz-tabs">
          <button
            type="button"
            className={!onlyPinned ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setOnlyPinned(false)}
          >
            全部视图 ({pool.filter((t) => activeCat === 'all' || t.cat === activeCat).length})
          </button>
          <button
            type="button"
            className={onlyPinned ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setOnlyPinned(true)}
          >
            置顶常用 ({pinnedIds.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="bz-btn bz-btn--sm" onClick={onExportBackup}>
            导出收藏 JSON
          </button>
          <button
            type="button"
            className="bz-btn bz-btn--sm"
            onClick={() => importRef.current?.click()}
          >
            导入备份
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  onImportBackup(reader.result);
                }
              };
              reader.readAsText(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <section className="bz-grid" style={{ marginTop: 18 }}>
        {visibleTools.map((item) => {
          const isPinned = pinnedIds.includes(item.id);
          const cardCls = item.hot
            ? 'bz-card bz-card--link bz-card--hot'
            : 'bz-card bz-card--link';

          const openItem = () => {
            if (item.route) {
              onNavigate(item.route, undefined, item.subToolId);
            } else if (item.url) {
              window.open(item.url, '_blank', 'noopener,noreferrer');
            }
          };

          return (
            <article
              key={item.id}
              className={cardCls}
              role="button"
              tabIndex={0}
              onClick={openItem}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openItem();
                }
              }}
            >
              <div className="bz-card-head">
                <span className={item.hot ? 'bz-ic bz-ic--on' : 'bz-ic'}>{item.ic}</span>
                <span className="bz-card-title">{item.name}</span>
                {item.badge && <span className={badgeClass(item.badgeTone)}>{item.badge}</span>}
                <button
                  type="button"
                  className={isPinned ? 'bz-card-pin is-pinned' : 'bz-card-pin'}
                  title={isPinned ? '取消置顶' : '置顶此项'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePin(item.id);
                  }}
                >
                  {isPinned ? '★' : '☆'}
                </button>
              </div>

              <p className="bz-card-desc">{item.desc}</p>

              <div className="bz-card-foot">
                <span>{item.catLabel}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {item.custom && (
                    <button
                      type="button"
                      className="bz-card-pin"
                      title="删除此自建条目"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomTool(item.id);
                      }}
                    >
                      删除
                    </button>
                  )}
                  <span className="go">{item.actionText} →</span>
                </span>
              </div>
            </article>
          );
        })}

        {visibleTools.length === 0 && matchedLocalTools.length === 0 && (
          <div className="bz-empty">
            <h3 className="bz-h3">未找到匹配的工具项</h3>
            <p className="bz-muted" style={{ marginTop: 8 }}>
              试试更换关键词、取消「置顶常用」筛选，或回到全部工具目录。
            </p>
            <button
              type="button"
              className="bz-btn"
              style={{ marginTop: 14 }}
              onClick={() => {
                setQuery('');
                setOnlyPinned(false);
                onSelectCat('all');
              }}
            >
              重置筛选
            </button>
          </div>
        )}
      </section>

      {matchedLocalTools.length > 0 && (
        <section className="bz-panel" style={{ marginTop: 18 }}>
          <div className="bz-panel-h">
            <h2 className="bz-h2">本地工具箱命中 ({matchedLocalTools.length})</h2>
            <button
              type="button"
              className="bz-btn bz-btn--text"
              onClick={() => onNavigate('toolbox')}
            >
              浏览全部 57 项 →
            </button>
          </div>
          <div className="tb-home-hits">
            {matchedLocalTools.map((t) => (
              <button
                key={t.id}
                type="button"
                className="tb-tool-item"
                onClick={() => onNavigate('toolbox', undefined, t.id)}
              >
                <span className="tb-tool-ic bz-mono">{t.ic}</span>
                <span className="tb-tool-meta">
                  <strong>{t.name}</strong>
                  <small>{t.desc}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="bz-banner bz-banner--lamp" style={{ marginTop: 22 }}>
        <span className="bz-pill">今日羊毛</span>
        <span style={{ flex: 1, fontSize: 13, color: 'var(--bz-ink-2)' }}>
          <b style={{ color: 'var(--bz-ink)' }}>每日巡检已更新：</b>
          Cloudflare Workers + R2 免费额度、美团/饿了么隐藏券与 7 项长期开发白嫖清单。
        </span>
        <button
          type="button"
          className="bz-btn bz-btn--text"
          onClick={() => onNavigate('deals')}
        >
          查看完整清单 →
        </button>
      </div>

      {modalOpen && (
        <div className="bz-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="bz-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bz-panel-h" style={{ marginBottom: 4 }}>
              <h2 className="bz-h2">新增自定义收藏</h2>
              <span>LOCAL STORAGE</span>
            </div>
            <p className="bz-muted">添加的书签自动保存在本机浏览器，支持随时导出 JSON 备份。</p>

            <form onSubmit={handleSubmitNew}>
              <div className="bz-form-row">
                <label className="bz-label">名称 *</label>
                <div className="bz-input">
                  <input
                    type="text"
                    placeholder="例如：Excalidraw 手绘白板"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="bz-form-row">
                <label className="bz-label">访问地址 *</label>
                <div className="bz-input">
                  <input
                    type="text"
                    placeholder="https://excalidraw.com"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="bz-form-grid">
                <div>
                  <label className="bz-label">所属板块</label>
                  <select
                    className="bz-select"
                    style={{ width: '100%' }}
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as Exclude<CategoryId, 'all'>)}
                  >
                    <option value="common">常用效率</option>
                    <option value="media">简谱与媒体</option>
                    <option value="netdisk">网盘与下载</option>
                    <option value="deals">常见羊毛</option>
                    <option value="games">网页小游戏</option>
                    <option value="private">私藏资源</option>
                  </select>
                </div>
                <div>
                  <label className="bz-label">两字母图标代码</label>
                  <div className="bz-input" style={{ height: 36 }}>
                    <input
                      type="text"
                      maxLength={2}
                      placeholder="EX"
                      value={newIc}
                      onChange={(e) => setNewIc(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="bz-form-row">
                <label className="bz-label">一句话描述</label>
                <div className="bz-input">
                  <input
                    type="text"
                    placeholder="说明这个工具解决什么问题"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 14,
                  fontSize: 13,
                  color: 'var(--bz-ink-2)',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={newPriv || newCat === 'private'}
                  onChange={(e) => setNewPriv(e.target.checked)}
                />
                <span>标记为私藏资源（关闭「私藏模式」时自动隐藏）</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button type="button" className="bz-btn" onClick={() => setModalOpen(false)}>
                  取消
                </button>
                <button type="submit" className="bz-btn bz-btn--primary">
                  保存到工具库
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
