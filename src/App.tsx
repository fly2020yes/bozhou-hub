import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findTool } from './app/catalog';
import { findModule } from './app/modules';
import { AppShell } from './components/AppShell';
import { DEFAULT_TOOLS } from './data/tools';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { HomePage } from './pages/HomePage';
import { ToolPage } from './pages/ToolPage';
import { ToolsPage } from './pages/ToolsPage';
import type { CategoryId, PageProps, RouteId, ToolItem } from './types/hub';

/**
 * 路由（hash）：
 *   #/                 概览
 *   #/tools[/<分类>]    工具目录          （分类见 app/catalog.ts）
 *   #/t/<工具id>        工具详情
 *   #/library[/<分类>]  收藏夹
 *   #/<模块id>          栏目模块          （见 app/modules.tsx）
 * 旧地址 #/toolbox/<id>、#/json 等会自动落到新地址。
 */
export interface RouteState {
  route: string;
  param?: string;
}

function parseHash(): RouteState {
  const raw = decodeURIComponent(window.location.hash.replace(/^#\/?/, '').split('?')[0]);
  const [head, sub] = raw.split('/');
  if (!head) return { route: 'home' };
  if (head === 'tools' || head === 'library') return { route: head, param: sub || undefined };
  if (head === 't') return { route: 't', param: sub };
  if (head === 'toolbox') return sub ? { route: 't', param: sub } : { route: 'tools' };
  if (!findModule(head) && findTool(head)) return { route: 't', param: head };
  return { route: head };
}

/** 兼容旧调用：onNavigate('home', cat) / onNavigate('toolbox', _, id) / onNavigate(moduleId) */
function toHash(route: RouteId, cat?: CategoryId, sub?: string) {
  if (route === 'home') return cat && cat !== 'all' ? `#/library/${cat}` : '#/';
  if (route === 'library') return cat && cat !== 'all' ? `#/library/${cat}` : '#/library';
  if (route === 'toolbox' || route === 't' || route === 'tool') return sub ? `#/t/${sub}` : '#/tools';
  if (route === 'tools') return sub ? `#/tools/${sub}` : '#/tools';
  return `#/${route}`;
}

export function App() {
  const [loc, setLoc] = useState<RouteState>(parseHash);
  const activeCat: CategoryId = loc.route === 'library' ? ((loc.param as CategoryId) ?? 'all') : 'all';
  const setActiveCat = useCallback((c: CategoryId) => { window.location.hash = toHash('library', c); }, []);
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
      setLoc(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const allTools = useMemo(() => [...DEFAULT_TOOLS, ...customTools], [customTools]);

  const handleNavigate = useCallback((nextRoute: RouteId, nextCat?: CategoryId, subToolId?: string) => {
    const target = toHash(nextRoute, nextCat, subToolId);
    if (window.location.hash !== target) window.location.hash = target;
    else window.scrollTo({ top: 0, behavior: 'smooth' });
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
      loc={loc}
      activeCat={activeCat}
      showPrivate={showPrivate}
      tools={allTools}
      onNavigate={handleNavigate}
      onTogglePrivate={handleTogglePrivate}
    >
      {(loc.route === 'home' || loc.route === 'library') && (
        <HomePage
          view={loc.route === 'library' ? 'library' : 'overview'}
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
      {loc.route === 'tools' && <ToolsPage key={loc.param ?? 'all'} cat={loc.param} />}
      {loc.route === 't' && <ToolPage key={loc.param} toolId={loc.param} onNavigate={handleNavigate} onToast={showToast} />}
      {!['home', 'library', 'tools', 't'].includes(loc.route) && (
        <ModuleRoute key={loc.route} route={loc.route} onNavigate={handleNavigate} onToast={showToast} />
      )}

      {toast && (
        <div className="bz-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </AppShell>
  );
}

function ModuleRoute({ route, onNavigate, onToast }: { route: string } & PageProps) {
  const mod = findModule(route);
  if (!mod || mod.status === 'soon' || !mod.page) return <ComingSoonPage moduleId={route} onNavigate={onNavigate} />;
  const Page = mod.page;
  return (
    <Suspense fallback={<div className="page-loading"><span className="spinner" />正在加载…</div>}>
      <Page onNavigate={onNavigate} onToast={onToast} />
    </Suspense>
  );
}

export default App;
