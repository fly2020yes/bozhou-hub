import { findModule, modulesIn } from '../app/modules';
import { Icon } from '../components/Icon';
import { PageHeader, Panel } from '../components/ui';
import type { NavigateFn } from '../types/hub';

interface Props {
  moduleId: string;
  onNavigate: NavigateFn;
}

/** 注册表中 status 为 soon（或尚未挂载页面）的模块统一显示此页 */
export function ComingSoonPage({ moduleId, onNavigate }: Props) {
  const mod = findModule(moduleId);
  if (!mod) {
    return (
      <>
        <PageHeader title="页面不存在" desc="这个地址没有对应的模块，可能已更名或下线。" icon="globe" eyebrow="404" />
        <button type="button" className="bz-btn bz-btn--primary" onClick={() => onNavigate('home')}>
          返回概览
        </button>
      </>
    );
  }
  const siblings = modulesIn(mod.section).filter((m) => m.id !== mod.id);
  return (
    <>
      <PageHeader moduleId={mod.id} />
      <div className="soon-wrap">
        <Panel className="soon-hero">
          <div className="soon-art" aria-hidden="true">
            <Icon name={mod.icon} size={36} strokeWidth={1.4} />
          </div>
          <h2>正在建造中</h2>
          <p>
            「{mod.title}」已经在路线图上。页面框架、导航与搜索入口都已就位，功能上线后会直接出现在这里。
          </p>
          <div className="soon-actions">
            <button type="button" className="bz-btn bz-btn--primary" onClick={() => onNavigate('home')}>
              返回概览
            </button>
            <button type="button" className="bz-btn" onClick={() => onNavigate('toolbox')}>
              先用本地工具箱
            </button>
          </div>
        </Panel>
        {siblings.length > 0 && (
          <Panel title="同组模块">
            <div className="mini-list">
              {siblings.map((m) => (
                <button key={m.id} type="button" className="mini-item" onClick={() => onNavigate(m.id)}>
                  <Icon name={m.icon} size={16} />
                  <span>{m.title}</span>
                  {m.status === 'soon' ? <em>规划中</em> : <Icon name="chevron" size={14} className="mini-go" />}
                </button>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
