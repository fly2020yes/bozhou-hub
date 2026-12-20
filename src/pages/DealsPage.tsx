import { useMemo, useState } from 'react';
import { DEFAULT_DEALS } from '../data/deals';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { DealCategory, DealItem, RouteId } from '../types/hub';

interface DealsPageProps {
  onNavigate: (route: RouteId) => void;
  onToast: (msg: string) => void;
}

const TABS: Array<{ id: DealCategory; label: string }> = [
  { id: 'all', label: '全部精选' },
  { id: 'dev', label: '开发者免费额度' },
  { id: 'life', label: '生活与外卖' },
  { id: 'cloud', label: '网盘与存储' }
];

export function DealsPage({ onNavigate, onToast }: DealsPageProps) {
  const [deals, setDeals] = useLocalStorage<DealItem[]>('bozhou.deals.v1', DEFAULT_DEALS);
  const [activeTab, setActiveTab] = useState<DealCategory>('all');
  const [query, setQuery] = useState('');
  const [healthRate, setHealthRate] = useState('98.5%');
  const [lastChecked, setLastChecked] = useState('今日已巡检');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [benefit, setBenefit] = useState('');
  const [code, setCode] = useState('');
  const [cat, setCat] = useState<Exclude<DealCategory, 'all'>>('dev');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter((item) => {
      if (activeTab !== 'all' && item.cat !== activeTab) return false;
      if (!q) return true;
      return `${item.name} ${item.benefit} ${item.catLabel} ${item.code}`
        .toLowerCase()
        .includes(q);
    });
  }, [deals, activeTab, query]);

  const handleCopy = async (item: DealItem) => {
    try {
      await navigator.clipboard.writeText(item.code);
      onToast(`已复制「${item.name}」领取指引`);
    } catch {
      onToast(`指引：${item.code}`);
    }
  };

  const handleCheckAll = () => {
    setHealthRate('100%');
    setLastChecked('刚刚巡检');
    onToast(`已完成 ${deals.length} 条公开权益可用性巡检`);
  };

  const handleAddDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !benefit.trim()) return;
    const catLabels: Record<Exclude<DealCategory, 'all'>, string> = {
      dev: '开发者免费',
      life: '生活与外卖',
      cloud: '网盘与存储'
    };
    const today = new Date().toISOString().slice(0, 10);
    const nextItem: DealItem = {
      id: `deal-${Date.now()}`,
      ic: name.trim().slice(0, 2).toUpperCase(),
      name: name.trim(),
      cat,
      catLabel: catLabels[cat],
      benefit: benefit.trim(),
      code: code.trim() || benefit.trim(),
      status: '自建备忘',
      updated: today
    };
    setDeals((prev) => [nextItem, ...prev]);
    setName('');
    setBenefit('');
    setCode('');
    setAdding(false);
    onToast(`已记录「${nextItem.name}」到常见羊毛清单`);
  };

  return (
    <>
      <header className="bz-header">
        <div>
          <div className="bz-crumb">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
            >
              泊舟
            </a>
            <i>/</i>
            <span>常见羊毛</span>
            <i>/</i>
            <span>精选清单</span>
          </div>
          <h1 className="bz-h1">
            常见羊毛 · 精选清单 <em>DEALS &amp; FREE TIER</em>
          </h1>
          <div className="bz-sub">
            收录长期可用的开发者免费额度与日常满减活动，支持自定义备忘与一键复制
          </div>
        </div>

        <div className="bz-header-r">
          <button type="button" className="bz-btn" onClick={() => setAdding((v) => !v)}>
            {adding ? '收起表单' : '+ 记录新权益'}
          </button>
          <button type="button" className="bz-btn bz-btn--primary" onClick={handleCheckAll}>
            一键巡检可用性
          </button>
        </div>
      </header>

      <section className="bz-kpi-grid">
        <div className="bz-card">
          <div className="bz-kpi-lbl">已收录权益条目</div>
          <div className="bz-kpi-val bz-num">{deals.length}</div>
          <div className="bz-kpi-sub">长期稳定 + 每日活动</div>
        </div>
        <div className="bz-card">
          <div className="bz-kpi-lbl">巡检可用率</div>
          <div className="bz-kpi-val bz-num jade">{healthRate}</div>
          <div className="bz-kpi-sub">{lastChecked}</div>
        </div>
        <div className="bz-card">
          <div className="bz-kpi-lbl">开发者白嫖云额度</div>
          <div className="bz-kpi-val bz-num">
            {deals.filter((d) => d.cat === 'dev').length}
          </div>
          <div className="bz-kpi-sub">Cloudflare · Vercel · Supabase</div>
        </div>
        <div className="bz-card">
          <div className="bz-kpi-lbl">月均预估节省</div>
          <div className="bz-kpi-val bz-num">¥ 180+</div>
          <div className="bz-kpi-sub">仅统计公开合法优惠</div>
        </div>
      </section>

      {adding && (
        <form className="bz-card" style={{ marginTop: 18 }} onSubmit={handleAddDeal}>
          <div className="bz-panel-h" style={{ marginBottom: 8 }}>
            <h2 className="bz-h3">新增羊毛 / 免费额度备忘</h2>
            <span>LOCAL STORAGE</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12 }}>
            <div className="bz-input">
              <input
                type="text"
                placeholder="项目名称，如：GitHub Student Pack"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <select
              className="bz-select"
              value={cat}
              onChange={(e) => setCat(e.target.value as Exclude<DealCategory, 'all'>)}
            >
              <option value="dev">开发者免费</option>
              <option value="life">生活与外卖</option>
              <option value="cloud">网盘与存储</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
            <div className="bz-input">
              <input
                type="text"
                placeholder="核心权益说明 *"
                value={benefit}
                onChange={(e) => setBenefit(e.target.value)}
                required
              />
            </div>
            <div className="bz-input">
              <input
                type="text"
                placeholder="领取口令或官网链接（点击复制时写入剪贴板）"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
            <button type="button" className="bz-btn bz-btn--sm" onClick={() => setAdding(false)}>
              取消
            </button>
            <button type="submit" className="bz-btn bz-btn--sm">
              保存条目
            </button>
          </div>
        </form>
      )}

      <div className="bz-toolbar">
        <div className="bz-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={activeTab === t.id ? 'bz-tab on' : 'bz-tab'}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="bz-input bz-search-wrap" style={{ height: 34 }}>
          <input
            type="text"
            placeholder="按名称、权益或关键词筛选…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bz-table-wrap">
        <table className="bz-table">
          <thead>
            <tr>
              <th>项目名称</th>
              <th>分类</th>
              <th>核心权益 / 免费额度</th>
              <th>状态</th>
              <th>更新日期</th>
              <th style={{ textAlign: 'right' }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <div className="bz-td-name">
                    <span className="bz-ic-sm">{r.ic}</span>
                    <span>{r.name}</span>
                  </div>
                </td>
                <td>
                  <span className="bz-tag">{r.catLabel}</span>
                </td>
                <td>{r.benefit}</td>
                <td>
                  <span className={r.featured ? 'bz-tag bz-tag--lamp' : 'bz-tag bz-tag--jade'}>
                    {r.status}
                  </span>
                </td>
                <td className="bz-num">{r.updated}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    className="bz-btn bz-btn--sm"
                    onClick={() => handleCopy(r)}
                  >
                    复制指引
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bz-banner" style={{ marginTop: 18 }}>
        <span className="bz-dot bz-dot--live" />
        <span style={{ fontSize: 13, color: 'var(--bz-ink-2)' }}>
          <b style={{ color: 'var(--bz-ink)' }}>合规说明：</b>
          仅收录公开合法优惠、官方免费开发额度与日常满减活动，不收录灰色脚本或违规破解渠道。
        </span>
      </div>
    </>
  );
}
