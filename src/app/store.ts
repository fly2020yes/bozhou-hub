import { useSyncExternalStore } from 'react';

/**
 * 轻量的本地持久化状态：工具收藏与最近使用。
 * 任何组件都可以直接用 useFavTools() / useRecentTools()，无需层层传参。
 */

type Listener = () => void;

function createListStore(key: string, max: number) {
  let cache: string[] = read();
  const listeners = new Set<Listener>();

  function read(): string[] {
    try {
      const raw = window.localStorage.getItem(key);
      const v = raw ? JSON.parse(raw) : [];
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
  function write(next: string[]) {
    cache = next.slice(0, max);
    try {
      window.localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      /* 存储不可用时只保留内存状态 */
    }
    listeners.forEach((l) => l());
  }
  return {
    get: () => cache,
    subscribe: (l: Listener) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    toggle: (id: string) => write(cache.includes(id) ? cache.filter((x) => x !== id) : [id, ...cache]),
    push: (id: string) => write([id, ...cache.filter((x) => x !== id)]),
    clear: () => write([])
  };
}

export const favStore = createListStore('bozhou.favTools.v1', 60);
export const recentStore = createListStore('bozhou.recentTools.v1', 12);

export const useFavTools = () => useSyncExternalStore(favStore.subscribe, favStore.get);
export const useRecentTools = () => useSyncExternalStore(recentStore.subscribe, recentStore.get);
