export type CategoryId =
  | 'all'
  | 'common'
  | 'media'
  | 'netdisk'
  | 'deals'
  | 'games'
  | 'private';

export type RouteId =
  | 'home'
  | 'toolbox'
  | 'jianpu'
  | 'games'
  | 'deals'
  | 'json'
  | 'url-parser';

export interface CategoryDef {
  id: CategoryId;
  label: string;
  code: string;
  privateOnly?: boolean;
}

export interface ToolItem {
  id: string;
  ic: string;
  name: string;
  desc: string;
  cat: Exclude<CategoryId, 'all'>;
  catLabel: string;
  badge?: string;
  badgeTone?: 'jade' | 'lamp' | 'info' | 'default';
  hot?: boolean;
  priv?: boolean;
  route?: RouteId;
  subToolId?: string;
  url?: string;
  actionText: string;
  custom?: boolean;
}

export type DealCategory = 'all' | 'dev' | 'life' | 'cloud';

export interface DealItem {
  id: string;
  ic: string;
  name: string;
  cat: Exclude<DealCategory, 'all'>;
  catLabel: string;
  benefit: string;
  code: string;
  url?: string;
  status: string;
  featured?: boolean;
  updated: string;
}
