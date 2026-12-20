import { useEffect, useState, type ReactNode } from 'react';
import { findModule, modulesIn, sectionOf, SECTIONS } from '../app/modules';
import { CATEGORIES } from '../data/tools';
import type { CategoryId, NavigateFn, RouteId, ToolItem } from '../types/hub';
import { CommandPalette } from './CommandPalette';
import { Icon, type IconName } from './Icon';

interface AppShellProps {
  route: RouteId;
  activeCat: CategoryId;
  showPrivate: boolean;
  tools: ToolItem[];
  onNavigate: NavigateFn;
  onTogglePrivate: () => void;
  children: ReactNode;
}

const CAT_ICON: Record<CategoryId, IconName> = {
  all: 'bookmark',
  common: 'bolt',
  media: 'music',
  netdisk: 'cloud',
  deals: 'gift',
  games: 'gamepad',
  private: 'lock'
};

const REPO_URL = 'https://github.com/fly2020yes/bozhou-hub';

export function AppShell({ route, activeCat, showPrivate, tools, onNavigate, onTogglePrivate, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pool = showPrivate ? tools : tools.filter((t) => !t.priv);
  const linkCats = CATEGORIES.filter((c) => c.id !== 'all' && (showPrivate || !c.privateOnly));

  const go: NavigateFn = (r, cat, sub) => {
    onNavigate(r, cat, sub);
    setDrawerOpen(false);
  };

  const mod = findModule(route);
  const crumbs: string[] =
    route === 'home'
      ? activeCat === 'all'
        ? ['概览']
        : ['收藏夹', CATEGORIES.find((c) => c.id === activeCat)?.label ?? '']
      : mod
        ? [sectionOf(mod.section).label, mod.title]
        : ['页面不存在'];

  const NavItem = ({ id, icon, label, meta, soon, active, onClick }: {
    id: string; icon: IconName; label: string; meta?: string | number; soon?: boolean; active: boolean; onClick: () => void;
  }) => (
    <button key={id} type="button" className={`nav-item${active ? ' on' : ''}${soon ? ' is-soon' : ''}`} onClick={onClick}>
      <Icon name={icon} size={16} />
      <span className="nav-label">{label}</span>
      {soon ? <span className="nav-soon">规划</span> : meta !== undefined && <span className="nav-meta">{meta}</span>}
    </button>
  );

  return (
    <>
      <div className="bz-backdrop" aria-hidden="true" />

      <div className="bz-app">
        {drawerOpen && <div className="bz-drawer-mask" onClick={() => setDrawerOpen(false)} />}

        <aside className={drawerOpen ? 'bz-side is-open' : 'bz-side'}>
          <a
            className="side-brand"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              go('home', 'all');
            }}
          >
            <img src="./mark-dark.svg" alt="" />
            <span>
              <b>泊舟 · 工具库</b>
              <small>Bozhou Hub</small>
            </span>
          </a>

          <button type="button" className="side-search" onClick={() => setPaletteOpen(true)}>
            <Icon name="search" size={15} />
            <span>搜索</span>
            <span className="bz-kbd">⌘K</span>
          </button>

          <nav className="side-nav" aria-label="主导航">
            <NavItem id="home" icon="home" label="概览" active={route === 'home' && activeCat === 'all'} onClick={() => go('home', 'all')} />

            {SECTIONS.map((sec) => (
              <div className="nav-group" key={sec.id}>
                <div className="nav-group-label">{sec.label}</div>
                {modulesIn(sec.id).map((m) => (
                  <NavItem
                    key={m.id}
                    id={m.id}
                    icon={m.icon}
                    label={m.title}
                    meta={m.meta}
                    soon={m.status === 'soon'}
                    active={route === m.id}
                    onClick={() => go(m.id)}
                  />
                ))}
              </div>
            ))}

            <div className="nav-group">
              <div className="nav-group-label">收藏夹</div>
              {linkCats.map((c) => (
                <NavItem
                  key={c.id}
                  id={c.id}
                  icon={CAT_ICON[c.id]}
                  label={c.label}
                  meta={pool.filter((t) => t.cat === c.id).length}
                  active={route === 'home' && activeCat === c.id}
                  onClick={() => go('home', c.id)}
                />
              ))}
            </div>
          </nav>

          <div className="side-foot">
            <button type="button" className={`side-toggle${showPrivate ? ' on' : ''}`} onClick={onTogglePrivate} title="显示或隐藏私藏资源">
              <Icon name={showPrivate ? 'eye' : 'eyeOff'} size={15} />
              <span>私藏资源</span>
              <span className="switch" aria-hidden="true"><i /></span>
            </button>
          </div>
        </aside>

        <div className="bz-body">
          <div className="topbar">
            <button type="button" className="icon-btn topbar-menu" onClick={() => setDrawerOpen(true)} aria-label="打开导航">
              <Icon name="menu" size={18} />
            </button>
            <nav className="crumbs" aria-label="当前位置">
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  go('home', 'all');
                }}
              >
                泊舟
              </a>
              {crumbs.map((c, i) => (
                <span key={i} className={i === crumbs.length - 1 ? 'is-current' : ''}>
                  <Icon name="chevron" size={13} />
                  {c}
                </span>
              ))}
            </nav>
            <div className="topbar-r">
              <button type="button" className="top-search" onClick={() => setPaletteOpen(true)}>
                <Icon name="search" size={15} />
                <span>搜索工具、页面或收藏</span>
                <span className="bz-kbd">⌘K</span>
              </button>
              <a className="icon-btn" href={REPO_URL} target="_blank" rel="noreferrer" title="GitHub 仓库">
                <Icon name="github" size={17} />
              </a>
            </div>
          </div>

          <main className="bz-main">
            <div className="bz-container">{children}</div>
            <footer className="bz-foot">
              <span className="foot-brand">
                <img src="./mark-dark.svg" alt="" />
                泊舟软件开发工作室
              </span>
              <span className="bz-slogan">以码为舟 · 以心为灯</span>
            </footer>
          </main>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={go} bookmarks={pool} />
    </>
  );
}
