import { useState, type ReactNode } from 'react';
import { CATEGORIES } from '../data/tools';
import type { CategoryId, RouteId, ToolItem } from '../types/hub';

interface AppShellProps {
  route: RouteId;
  activeCat: CategoryId;
  showPrivate: boolean;
  tools: ToolItem[];
  onNavigate: (route: RouteId, cat?: CategoryId) => void;
  onTogglePrivate: () => void;
  children: ReactNode;
}

const BUILTIN_LINKS: Array<{ route: RouteId; label: string; tag: string }> = [
  { route: 'toolbox', label: '全能本地工具箱', tag: '57' },
  { route: 'jianpu', label: '简谱工作台', tag: 'JP' },
  { route: 'games', label: '网页小游戏', tag: '2K' },
  { route: 'deals', label: '常见羊毛清单', tag: 'YM' },
  { route: 'json', label: 'JSON 格式化', tag: '{}' },
  { route: 'url-parser', label: '下载链接解析', tag: 'DL' }
];

export function AppShell({
  route,
  activeCat,
  showPrivate,
  tools,
  onNavigate,
  onTogglePrivate,
  children
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visiblePool = showPrivate ? tools : tools.filter((t) => !t.priv);
  const visibleCats = CATEGORIES.filter((c) => showPrivate || !c.privateOnly);

  const handleCatClick = (catId: CategoryId) => {
    onNavigate('home', catId);
    setDrawerOpen(false);
  };

  const handleRouteClick = (target: RouteId) => {
    onNavigate(target);
    setDrawerOpen(false);
  };

  return (
    <>
      <div className="bz-sky" aria-hidden="true" />
      <div className="bz-gridbg" aria-hidden="true" />
      <div className="bz-stars" aria-hidden="true" />
      <svg
        className="bz-waves"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bz-wv" x1="0" x2="1">
            <stop offset="0" stopColor="#56b8ad" stopOpacity="0" />
            <stop offset="0.5" stopColor="#56b8ad" stopOpacity="0.32" />
            <stop offset="1" stopColor="#3b8f94" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 150 C200 120 360 180 560 150 S900 100 1100 140 1340 170 1440 130"
          fill="none"
          stroke="url(#bz-wv)"
          strokeWidth="2"
        />
        <path
          d="M0 180 C220 160 420 205 640 178 S1000 140 1200 172 1380 190 1440 168"
          fill="none"
          stroke="url(#bz-wv)"
          strokeWidth="1.2"
          opacity="0.6"
        />
        <path
          d="M120 205 C360 192 560 214 820 200"
          fill="none"
          stroke="url(#bz-wv)"
          strokeWidth="1"
          opacity="0.4"
        />
      </svg>
      <img
        className="bz-wm"
        src="./mark-dark.svg"
        alt=""
        aria-hidden="true"
      />

      <div className="bz-app">
        {/* 移动端顶栏 */}
        <div className="bz-mobile-bar">
          <a
            className="bz-brand"
            href="#/"
            style={{ padding: 0 }}
            onClick={(e) => {
              e.preventDefault();
              handleCatClick('all');
            }}
          >
            <img src="./mark-dark.svg" alt="泊舟" style={{ width: 32, height: 28 }} />
            <div>
              <b style={{ fontSize: 15 }}>泊舟 · 工具库</b>
            </div>
          </a>
          <button
            type="button"
            className="bz-btn bz-btn--sm"
            onClick={() => setDrawerOpen((v) => !v)}
          >
            {drawerOpen ? '关闭菜单' : '目录导航'}
          </button>
        </div>

        {drawerOpen && (
          <div
            className="bz-mobile-drawer-backdrop"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <aside className={drawerOpen ? 'bz-side is-open' : 'bz-side'}>
          <a
            className="bz-brand"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleCatClick('all');
            }}
          >
            <img src="./mark-dark.svg" alt="泊舟" />
            <div>
              <b>泊舟 · 工具库</b>
              <small>Bozhou Hub</small>
            </div>
          </a>

          <nav className="bz-nav" aria-label="主导航">
            <div className="bz-nav-group-label">工具目录</div>
            {visibleCats.map((cat) => {
              const count =
                cat.id === 'all'
                  ? visiblePool.length
                  : visiblePool.filter((t) => t.cat === cat.id).length;
              const isActive = route === 'home' && activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={isActive ? 'bz-nav-btn on' : 'bz-nav-btn'}
                  onClick={() => handleCatClick(cat.id)}
                >
                  <span>{cat.label}</span>
                  <span className="cnt">{count}</span>
                </button>
              );
            })}

            <div className="bz-nav-sep" />
            <div className="bz-nav-group-label">内置工作台</div>

            {BUILTIN_LINKS.map((item) => {
              const isActive = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  className={isActive ? 'bz-nav-btn on' : 'bz-nav-btn'}
                  onClick={() => handleRouteClick(item.route)}
                >
                  <span>{item.label}</span>
                  <span className="cnt">{item.tag}</span>
                </button>
              );
            })}
          </nav>

          <div className="bz-side-foot">
            <button
              type="button"
              className={showPrivate ? 'bz-private-btn on' : 'bz-private-btn'}
              onClick={onTogglePrivate}
              title="切换公开视图或私藏资源显示"
            >
              <span className="st">
                <span className={showPrivate ? 'bz-dot bz-dot--live' : 'bz-dot'} />
                <span>私藏模式</span>
              </span>
              <span className="mode-lbl">{showPrivate ? 'PRIVATE ON' : 'PUBLIC'}</span>
            </button>
          </div>
        </aside>

        <main className="bz-main">
          {children}
          <footer className="bz-foot">
            <span>泊舟软件开发工作室 · BOZHOU SOFTWARE STUDIO · v1.0</span>
            <span className="bz-slogan">以码为舟 · 以心为灯</span>
          </footer>
        </main>
      </div>
    </>
  );
}
