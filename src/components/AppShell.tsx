import { useEffect, useState, type ReactNode } from 'react';
import type { RouteState } from '../App';
import { TOOL_CATS, TOOLS, findTool, findToolCat, toolsIn } from '../app/catalog';
import { findModule, modulesIn, sectionOf, SECTIONS } from '../app/modules';
import { CATEGORIES } from '../data/tools';
import type { CategoryId, NavigateFn, ToolItem } from '../types/hub';
import { CommandPalette } from './CommandPalette';
import { Icon, type IconName } from './Icon';

interface AppShellProps {
  loc: RouteState;
  activeCat: CategoryId;
  showPrivate: boolean;
  tools: ToolItem[];
  onNavigate: NavigateFn;
  onTogglePrivate: () => void;
  children: ReactNode;
}

const REPO_URL = 'https://github.com/fly2020yes/bozhou-hub';

export function AppShell({ loc, activeCat, showPrivate, tools, onNavigate, onTogglePrivate, children }: AppShellProps) {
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

  const go: NavigateFn = (r, cat, sub) => {
    onNavigate(r, cat, sub);
    setDrawerOpen(false);
  };

  const route = loc.route;
  const mod = findModule(route);
  const tool = route === 't' ? findTool(loc.param) : undefined;
  const tcat = route === 'tools' ? findToolCat(loc.param) : tool ? findToolCat(tool.cat) : undefined;
  const bmCat = CATEGORIES.find((c) => c.id === activeCat);
  type Crumb = { label: string; href?: string };
  const crumbs: Crumb[] =
    route === 'home'
      ? [{ label: '概览' }]
      : route === 'library'
        ? [{ label: '收藏夹', href: '#/library' }, ...(activeCat !== 'all' && bmCat ? [{ label: bmCat.label }] : [])]
        : route === 'tools' || route === 't'
          ? [
              { label: '工具', href: '#/tools' },
              ...(tcat ? [{ label: tcat.label, href: `#/tools/${tcat.id}` }] : []),
              ...(tool ? [{ label: tool.name }] : [])
            ]
          : mod
            ? [{ label: sectionOf(mod.section).label }, { label: mod.title }]
            : [{ label: '页面不存在' }];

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
              go('home');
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
            <NavItem id="home" icon="home" label="概览" active={route === 'home'} onClick={() => go('home')} />

            <div className="nav-group">
              <div className="nav-group-label">工具</div>
              <NavItem id="tools" icon="grid" label="全部工具" meta={TOOLS.length} active={route === 'tools' && !tcat} onClick={() => go('tools')} />
              {TOOL_CATS.map((c) => (
                <NavItem
                  key={c.id}
                  id={c.id}
                  icon={c.icon}
                  label={c.label}
                  meta={toolsIn(c.id).length}
                  active={(route === 'tools' || route === 't') && tcat?.id === c.id}
                  onClick={() => go('tools', undefined, c.id)}
                />
              ))}
            </div>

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
              <div className="nav-group-label">我的</div>
              <NavItem id="library" icon="bookmark" label="收藏夹" meta={pool.length} active={route === 'library'} onClick={() => go('library')} />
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
                  go('home');
                }}
              >
                泊舟
              </a>
              {crumbs.map((c, i) => (
                <span key={i} className={i === crumbs.length - 1 ? 'is-current' : ''}>
                  <Icon name="chevron" size={13} />
                  {c.href && i < crumbs.length - 1 ? <a href={c.href}>{c.label}</a> : c.label}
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
