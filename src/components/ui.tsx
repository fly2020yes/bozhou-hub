import type { ReactNode } from 'react';
import { findModule, sectionOf } from '../app/modules';
import { Icon, type IconName } from './Icon';

/**
 * 泊舟页面基础组件 —— 所有模块页面都用它们搭建，保证风格一致。
 *
 *   <PageHeader moduleId="json" actions={<Button>…</Button>} />
 *   <Panel title="输入" extra="295 chars">…</Panel>
 */

const STATUS_LABEL = { live: '', beta: 'BETA', soon: '规划中' } as const;

interface PageHeaderProps {
  /** 从模块注册表读取标题、说明、分组与图标 */
  moduleId?: string;
  title?: ReactNode;
  desc?: ReactNode;
  icon?: IconName;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  /** 标题下方的附加信息（统计、状态等） */
  children?: ReactNode;
}

export function PageHeader({ moduleId, title, desc, icon, eyebrow, actions, children }: PageHeaderProps) {
  const mod = findModule(moduleId);
  const sec = mod ? sectionOf(mod.section) : undefined;
  const ic = icon ?? mod?.icon;
  return (
    <header className="pg-head">
      <div className="pg-head-main">
        {ic && (
          <span className={`pg-head-ic tone-${sec?.tone ?? 'jade'}`}>
            <Icon name={ic} size={20} />
          </span>
        )}
        <div className="pg-head-txt">
          <div className="pg-eyebrow">
            {eyebrow ?? (
              <>
                <span>{sec?.label ?? '泊舟'}</span>
                {mod?.status && mod.status !== 'live' && (
                  <span className={`bz-badge ${mod.status === 'soon' ? 'is-soon' : 'is-beta'}`}>
                    {STATUS_LABEL[mod.status]}
                  </span>
                )}
                {mod?.meta && <span className="bz-badge">{mod.meta}</span>}
              </>
            )}
          </div>
          <h1 className="pg-title">{title ?? mod?.title}</h1>
          {(desc ?? mod?.desc) && <p className="pg-desc">{desc ?? mod?.desc}</p>}
          {children}
        </div>
      </div>
      {actions && <div className="pg-actions">{actions}</div>}
    </header>
  );
}

interface PanelProps {
  title?: ReactNode;
  /** 标题右侧：说明文字或操作 */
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
