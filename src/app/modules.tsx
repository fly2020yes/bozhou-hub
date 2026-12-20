import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { IconName } from '../components/Icon';
import type { PageProps } from '../types/hub';

/**
 * ============================================================
 *  泊舟 · 模块注册表（工具以外的栏目）
 * ============================================================
 *  「工具」统一登记在 app/catalog.ts；这里只放资讯、创作、娱乐等
 *  拥有独立栏目的模块。侧栏、首页、⌘K、面包屑都从这两处自动生成。
 *
 *  新增一个栏目页面：
 *   1. 在 src/pages/ 新建页面组件（接收 PageProps），用 <PageHeader moduleId>
 *      与 <Panel> 搭建。
 *   2. 在 MODULES 追加一条，id 即路由（#/<id>）。
 *   3. 填上 page 并把 status 改为 'live'；未上线的显示统一的「规划中」页面。
 * ============================================================
 */

export type SectionId = 'info' | 'fun';

export interface SectionDef {
  id: SectionId;
  label: string;
  en: string;
  tone: 'jade' | 'blue' | 'amber' | 'rose';
  desc: string;
}

export const SECTIONS: SectionDef[] = [
  { id: 'info', label: '资讯与生活', en: 'Feeds', tone: 'amber', desc: '热点、行情与日常羊毛' },
  { id: 'fun', label: '创作与娱乐', en: 'Studio', tone: 'rose', desc: '简谱创作与休闲小游戏' }
];

export type ModuleStatus = 'live' | 'beta' | 'soon';

export interface ModuleDef {
  id: string;
  title: string;
  desc: string;
  section: SectionId;
  icon: IconName;
  status: ModuleStatus;
  keywords?: string;
  meta?: string;
  page?: LazyExoticComponent<ComponentType<PageProps>>;
}

const named = <K extends string>(loader: () => Promise<Record<K, ComponentType<PageProps>>>, key: K) =>
  lazy(() => loader().then((m) => ({ default: m[key] })));

export const MODULES: ModuleDef[] = [
  { id: 'news', title: '热点新闻', desc: '多源热榜聚合，按领域订阅', section: 'info', icon: 'news', status: 'soon', keywords: 'news 新闻 热榜 热点' },
  { id: 'stocks', title: '股票行情', desc: '自选股、指数与涨跌概览', section: 'info', icon: 'trend', status: 'soon', keywords: 'stock 股票 行情 自选 指数' },
  {
    id: 'deals',
    title: '羊毛清单',
    desc: '开发者免费额度与日常满减，支持备忘与一键复制',
    section: 'info',
    icon: 'gift',
    status: 'live',
    keywords: 'deals 羊毛 优惠 免费额度 满减',
    page: named(() => import('../pages/DealsPage'), 'DealsPage')
  },
  {
    id: 'jianpu',
    title: '简谱工作台',
    desc: '数字简谱排版、移调与 Web Audio 试听',
    section: 'fun',
    icon: 'music',
    status: 'live',
    keywords: 'jianpu 简谱 乐谱 试听 移调',
    page: named(() => import('../pages/JianpuPage'), 'JianpuPage')
  },
  {
    id: 'games',
    title: '小游戏',
    desc: '2048 与经典扫雷，本地记录最高分',
    section: 'fun',
    icon: 'gamepad',
    status: 'live',
    keywords: 'games 2048 扫雷 游戏',
    page: named(() => import('../pages/GamesPage'), 'GamesPage')
  }
];

export const findModule = (id?: string) => MODULES.find((m) => m.id === id);
export const sectionOf = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
export const modulesIn = (id: SectionId) => MODULES.filter((m) => m.section === id);
