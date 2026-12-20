import type { CSSProperties, ReactNode } from 'react';
import { findTool, findToolCat, KIND_LABEL } from '../app/catalog';
import { findModule, sectionOf } from '../app/modules';
import { favStore, useFavTools } from '../app/store';
import { Icon, type IconName } from './Icon';

/**
 * 泊舟页面基础组件 —— 所有页面都用它们搭建，保证风格一致。
 *
 *   <PageHeader moduleId="json" actions={<button className="bz-btn">…</button>} />
 *   <Panel title="输入" extra="295 chars">…</Panel>
 *
 * moduleId 可以是栏目模块（app/modules.tsx）或工具（app/catalog.ts）的 id；
 * 是工具时，页头会自动带上分类、本地 / AI 标记、收藏与复制链接。
 */

const TONE_COLOR = { jade: '#34d1bb', blue: '#74a7ff', amber: '#f0b45c', rose: '#f2809a' } as const;

interface PageHeaderProps {
  moduleId?: string;
  title?: ReactNode;
  desc?: ReactNode;
  icon?: IconName;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ moduleId, title, desc, icon, eyebrow, actions, children }: PageHeaderProps) {
  const mod = findModule(moduleId);
  const tool = mod ? undefined : findTool(moduleId);
  const cat = tool ? findToolCat(tool.cat) : undefined;
  const favs = useFavTools();

  const color = cat?.color ?? (mod ? TONE_COLOR[sectionOf(mod.section).tone] : TONE_COLOR.jade);
  const ic = icon ?? mod?.icon;
  const isFav = tool ? favs.includes(tool.id) : false;

  const autoEyebrow = tool ? (
    <>
      <a href={`#/tools/${tool.cat}`} className="pg-eyebrow-link">{cat?.label}</a>
      <span className={`bz-badge ${tool.kind === 'ai' ? 'is-beta' : 'is-ok'}`}>{KIND_LABEL[tool.kind]}</span>
      {tool.kind === 'ai' && tool.runtime !== 'cloud' && tool.status === 'live' && <span className="bz-badge is-ok">本地运行</span>}
      {tool.isNew && <span className="bz-badge is-lamp">NEW</span>}
      {tool.status === 'soon' && <span className="bz-badge is-soon">规划中</span>}
    </>
  ) : mod ? (
    <>
      <span>{sectionOf(mod.section).label}</span>
      {mod.status === 'soon' && <span className="bz-badge is-soon">规划中</span>}
      {mod.status === 'beta' && <span className="bz-badge is-beta">BETA</span>}
      {mod.meta && <span className="bz-badge">{mod.meta}</span>}
    </>
  ) : null;

  return (
    <header className="pg-head">
      <div className="pg-head-main">
        <span className="pg-head-ic" style={{ '--t': color } as CSSProperties}>
          {ic ? <Icon name={ic} size={20} /> : <b>{tool?.ic ?? '泊'}</b>}
        </span>
        <div className="pg-head-txt">
          <div className="pg-eyebrow">{eyebrow ?? autoEyebrow}</div>
          <h1 className="pg-title">{title ?? mod?.title ?? tool?.name}</h1>
          {(desc ?? mod?.desc ?? tool?.desc) && <p className="pg-desc">{desc ?? mod?.desc ?? tool?.desc}</p>}
          {children}
        </div>
      </div>
      <div className="pg-actions">
        {actions}
        {tool && (
          <>
            <button
              type="button"
              className={`icon-btn bordered${isFav ? ' is-on' : ''}`}
              title={isFav ? '取消收藏' : '收藏此工具'}
              onClick={() => favStore.toggle(tool.id)}
            >
              <Icon name="star" size={16} />
            </button>
            <button
              type="button"
              className="icon-btn bordered"
              title="复制工具链接"
              onClick={() => navigator.clipboard?.writeText(window.location.href)}
            >
              <Icon name="link" size={16} />
            </button>
          </>
        )}
      </div>
    </header>
  );
}

interface PanelProps {
  title?: ReactNode;
  extra?: ReactNode;
  className?: string;
  flush?: boolean;
  children: ReactNode;
}

export function Panel({ title, extra, className, flush, children }: PanelProps) {
  return (
    <section className={`bz-panel${flush ? ' is-flush' : ''}${className ? ` ${className}` : ''}`}>
      {(title || extra) && (
        <div className="bz-panel-h">
          {title && <h2 className="bz-panel-title">{title}</h2>}
          {extra && <span className="bz-panel-extra">{extra}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function SectionTitle({ title, extra }: { title: ReactNode; extra?: ReactNode }) {
  return (
    <div className="sec-title">
      <h2>{title}</h2>
      {extra && <div className="sec-title-extra">{extra}</div>}
    </div>
  );
}

export function EmptyState({ icon = 'search', title, desc, action }: { icon?: IconName; title: ReactNode; desc?: ReactNode; action?: ReactNode }) {
  return (
    <div className="bz-empty">
      <span className="bz-empty-ic"><Icon name={icon} size={20} /></span>
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      {action}
    </div>
  );
}

/** 工具图标块：两字母代号 + 分类色 */
export function ToolGlyph({ ic, color, size = 'md' }: { ic: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`tool-glyph is-${size}`} style={{ '--t': color } as CSSProperties}>
      {ic}
    </span>
  );
}
