import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DEFAULT_TOOLS } from './data/tools';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DealsPage } from './pages/DealsPage';
import { GamesPage } from './pages/GamesPage';
import { HomePage } from './pages/HomePage';
import { JianpuPage } from './pages/JianpuPage';
import { JsonToolPage } from './pages/JsonToolPage';
import { ToolboxPage } from './pages/ToolboxPage';
import { UrlParserPage } from './pages/UrlParserPage';
import type { CategoryId, RouteId, ToolItem } from './types/hub';

const ROUTE_HASH: Record<RouteId, string> = {
  home: '#/',
  toolbox: '#/toolbox',
  jianpu: '#/jianpu',
  games: '#/games',
  deals: '#/deals',
  json: '#/json',
  'url-parser': '#/url-parser'
};

function parseHashState(): { route: RouteId; subToolId?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  const [head, sub] = raw.split('/');
  if (head === 'toolbox') return { route: 'toolbox', subToolId: sub || undefined };
  if (head === 'jianpu') return { route: 'jianpu' };
  if (head === 'games') return { route: 'games' };
  if (head === 'deals') return { route: 'deals' };
  if (head === 'json') return { route: 'json' };
  if (head === 'url-parser') return { route: 'url-parser' };
  return { route: 'home' };
}

export function App() {
  const initHash = parseHashState();
  const [route, setRoute] = useState<RouteId>(initHash.route);
  const [toolboxSubId, setToolboxSubId] = useState<string | undefined>(initHash.subToolId);
  const [activeCat, setActiveCat] = useState<CategoryId>('all');
  const [showPrivate, setShowPrivate] = useLocalStorage<boolean>('bozhou.showPrivate.v1', true);
  const [customTools, setCustomTools] = useLocalStorage<ToolItem[]>('bozhou.customTools.v1', []);
  const [pinnedIds, setPinnedIds] = useLocalStorage<string[]>('bozhou.pinnedIds.v1', ['tb', 'jp', '2k']);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashState();
      setRoute(next.route);
      if (next.route === 'toolbox') setToolboxSubId(next.subToolId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const allTools = useMemo(() => [...DEFAULT_TOOLS, ...customTools], [customTools]);

  const handleNavigate = useCallback((nextRoute: RouteId, nextCat?: CategoryId, subToolId?: string) => {
    setRoute(nextRoute);
    if (nextCat) setActiveCat(nextCat);
    if (nextRoute === 'toolbox') {
      setToolboxSubId(subToolId);
    }
    const targetHash = nextRoute === 'toolbox' && subToolId ? `#/toolbox/${subToolId}` : ROUTE_HASH[nextRoute];
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTogglePrivate = useCallback(() => {
    setShowPrivate((prev) => {
      const next = !prev;
      if (!next && activeCat === 'private') setActiveCat('all');
      showToast(next ? '已开启私藏模式（显示 PRIVATE 资源）' : '已切换为公开视图（隐藏私藏资源）');
      return next;
    });
  }, [activeCat, setShowPrivate, showToast]);

  const handleTogglePin = useCallback(
    (id: string) => {
      setPinnedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        showToast(exists ? '已取消置顶' : '已置顶到工具库前排');
        return next;
      });
    },
    [setPinnedIds, showToast]
  );

  const handleAddTool = useCallback(
    (item: ToolItem) => {
      setCustomTools((prev) => [item, ...prev]);
      showToast(`已新增收藏「${item.name}」`);
    },
    [setCustomTools, showToast]
  );

  const handleRemoveCustomTool = useCallback(
    (id: string) => {
      setCustomTools((prev) => prev.filter((t) => t.id !== id));
      setPinnedIds((prev) => prev.filter((x) => x !== id));
      showToast('已删除该自建收藏');
    },
    [setCustomTools, setPinnedIds, showToast]
  );

  const handleExportBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      studio: '泊舟软件开发工作室',
      customTools,
      pinnedIds
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bozhou-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出收藏与置顶配置 JSON');
  }, [customTools, pinnedIds, showToast]);

  const handleImportBackup = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as {
          customTools?: ToolItem[];
          pinnedIds?: string[];
        };
        if (Array.isArray(parsed.customTools)) {
          setCustomTools(parsed.customTools);
        }
        if (Array.isArray(parsed.pinnedIds)) {
          setPinnedIds(parsed.pinnedIds);
        }
        showToast('已成功恢复 JSON 备份');
      } catch {
        showToast('导入失败：JSON 格式不正确');
      }
    },
    [setCustomTools, setPinnedIds, showToast]
  );

  return (
    <AppShell
      route={route}
      activeCat={activeCat}
      showPrivate={showPrivate}
      tools={allTools}
      onNavigate={handleNavigate}
      onTogglePrivate={handleTogglePrivate}
    >
      {route === 'home' && (
        <HomePage
          activeCat={activeCat}
          showPrivate={showPrivate}
          tools={allTools}
          pinnedIds={pinnedIds}
          onSelectCat={setActiveCat}
          onNavigate={handleNavigate}
          onTogglePin={handleTogglePin}
          onAddTool={handleAddTool}
          onRemoveCustomTool={handleRemoveCustomTool}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onToast={showToast}
        />
      )}
      {route === 'toolbox' && (
        <ToolboxPage
          initialToolId={toolboxSubId}
          onSelectTool={(id) => {
            setToolboxSubId(id);
            const h = `#/toolbox/${id}`;
            if (window.location.hash !== h) window.history.replaceState(null, '', h);
          }}
        />
      )}
      {route === 'jianpu' && <JianpuPage onNavigate={handleNavigate} onToast={showToast} />}
      {route === 'games' && <GamesPage onNavigate={handleNavigate} />}
      {route === 'deals' && <DealsPage onNavigate={handleNavigate} onToast={showToast} />}
      {route === 'json' && <JsonToolPage onNavigate={handleNavigate} onToast={showToast} />}
      {route === 'url-parser' && <UrlParserPage onNavigate={handleNavigate} onToast={showToast} />}

      {toast && (
        <div className="bz-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </AppShell>
  );
}

export default App;
