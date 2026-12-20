import { useEffect, useMemo, useRef, useState } from 'react';
import { MODULES, sectionOf } from '../app/modules';
import { TOOLS, TOOL_CATS, findTool, findToolCat } from '../app/catalog';
import { useRecentTools } from '../app/store';
import type { NavigateFn, ToolItem } from '../types/hub';
import { Icon, type IconName } from './Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: NavigateFn;
  bookmarks: ToolItem[];
}

interface Hit {
  key: string;
  group: string;
  title: string;
  sub: string;
  icon?: IconName;
  mono?: string;
  hint?: string;
  run: () => void;
}

export function CommandPalette({ open, onClose, onNavigate, bookmarks }: Props) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recents = useRecentTools();

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    const match = (text: string) => !s || text.toLowerCase().includes(s);
    const out: Hit[] = [];
    const toolHit = (t: (typeof TOOLS)[number], group: string): Hit => ({
      key: `${group}-${t.id}`,
      group,
      title: t.name,
      sub: t.desc,
      mono: t.ic,
      hint: `${findToolCat(t.cat)?.label ?? ''}${t.kind === 'ai' ? ' · AI' : ''}${t.status === 'soon' ? ' · 规划中' : ''}`,
      run: () => onNavigate('t', undefined, t.id)
    });
    if (!s) {
      recents.map((id) => findTool(id)).filter(Boolean).slice(0, 5).forEach((t) => out.push(toolHit(t!, '最近使用')));
      TOOL_CATS.forEach((c) =>
        out.push({ key: `c-${c.id}`, group: '工具分类', title: c.label, sub: c.desc, icon: c.icon, run: () => onNavigate('tools', undefined, c.id) })
      );
    }
    MODULES.forEach((m) => {
      if (!match(`${m.title} ${m.desc} ${m.keywords ?? ''} ${m.id}`)) return;
      out.push({
        key: `m-${m.id}`,
        group: '栏目',
        title: m.title,
        sub: m.desc,
        icon: m.icon,
        hint: m.status === 'soon' ? '规划中' : sectionOf(m.section).label,
        run: () => onNavigate(m.id)
      });
    });
    if (s) {
      TOOLS.forEach((t) => {
        if (match(`${t.name} ${t.desc} ${t.keywords} ${t.id}`)) out.push(toolHit(t, '工具'));
      });
      TOOL_CATS.forEach((c) => {
        if (match(`${c.label} ${c.en} ${c.desc}`))
          out.push({ key: `c-${c.id}`, group: '工具分类', title: c.label, sub: c.desc, icon: c.icon, run: () => onNavigate('tools', undefined, c.id) });
      });
      bookmarks.forEach((b) => {
        if (!b.url || !match(`${b.name} ${b.desc} ${b.url}`)) return;
        out.push({
          key: `b-${b.id}`,
          group: '收藏夹',
          title: b.name,
          sub: b.url.replace(/^https?:\/\//, ''),
          mono: b.ic,
          hint: '外链',
          run: () => window.open(b.url, '_blank', 'noopener,noreferrer')
        });
      });
    }
    return out.slice(0, 40);
  }, [q, bookmarks, onNavigate, recents]);

  useEffect(() => setIdx(0), [q]);

  useEffect(() => {
    listRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!open) return null;

  const exec = (h?: Hit) => {
    if (!h) return;
    onClose();
    h.run();
  };

  let lastGroup = '';
  return (
    <div className="cmdk-backdrop" onMouseDown={onClose}>
      <div className="cmdk" role="dialog" aria-label="全局搜索" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmdk-input">
          <Icon name="search" size={17} />
          <input
            ref={inputRef}
            value={q}
            placeholder={`搜索 ${TOOLS.length} 项工具、栏目或收藏…`}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIdx((i) => Math.min(i + 1, hits.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                exec(hits[idx]);
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
          />
          <span className="bz-kbd">ESC</span>
        </div>
        <div className="cmdk-list" ref={listRef}>
          {hits.length === 0 && <div className="cmdk-empty">没有找到「{q}」相关的内容</div>}
          {hits.map((h, i) => {
            const head = h.group !== lastGroup ? h.group : '';
            lastGroup = h.group;
            return (
              <div key={h.key}>
                {head && <div className="cmdk-group">{head}</div>}
                <button
                  type="button"
                  className={i === idx ? 'cmdk-item is-active' : 'cmdk-item'}
                  onMouseMove={() => setIdx(i)}
                  onClick={() => exec(h)}
                >
                  <span className="cmdk-ic">{h.icon ? <Icon name={h.icon} size={16} /> : <b>{h.mono}</b>}</span>
                  <span className="cmdk-txt">
                    <strong>{h.title}</strong>
                    <small>{h.sub}</small>
                  </span>
                  {h.hint && <span className="cmdk-hint">{h.hint}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="cmdk-foot">
          <span><span className="bz-kbd">↑</span><span className="bz-kbd">↓</span> 选择</span>
          <span><span className="bz-kbd">↵</span> 打开</span>
          <span className="cmdk-brand">泊舟 · 工具库</span>
        </div>
      </div>
    </div>
  );
}
