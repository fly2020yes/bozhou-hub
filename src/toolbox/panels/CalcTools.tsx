import { useMemo, useState } from 'react';
import { copyText } from '../helpers';

/* ============================================================
   1. 科学计算器 & 分数计算器 (calc) — 安全递归下降求值器
   ============================================================ */
function evalMathExpr(raw: string): number {
  const s = raw.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
  let i = 0;

  const peek = () => s[i] || '';
  const eat = (ch: string) => {
    if (s[i] !== ch) throw new Error(`期望 '${ch}'`);
    i++;
  };

  const parseExpr = (): number => {
    let v = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const rhs = parseTerm();
      v = op === '+' ? v + rhs : v - rhs;
    }
    return v;
  };

  const parseTerm = (): number => {
    let v = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      if (s.slice(i, i + 2) === '**') break;
      const op = s[i++];
      const rhs = parsePower();
      if (op === '*') v *= rhs;
      else if (op === '/') v /= rhs;
      else v %= rhs;
    }
    return v;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (s.slice(i, i + 2) === '**') {
      i += 2;
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '+') { i++; return parseUnary(); }
    if (peek() === '-') { i++; return -parseUnary(); }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      eat('(');
      const v = parseExpr();
      eat(')');
      return v;
    }
    const numM = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numM) {
      i += numM[0].length;
      return Number(numM[0]);
    }
    const idM = s.slice(i).match(/^[a-zA-Z_]+/);
    if (idM) {
      const name = idM[0].toLowerCase();
      i += name.length;
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      eat('(');
      const arg = parseExpr();
      eat(')');
      const fns: Record<string, (x: number) => number> = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
        sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp,
        floor: Math.floor, ceil: Math.ceil, round: Math.round, deg: (x) => (x * 180) / Math.PI, rad: (x) => (x * Math.PI) / 180
      };
      if (!fns[name]) throw new Error(`未知函数 ${name}`);
      return fns[name](arg);
    }
    throw new Error(`无法解析位置 ${i}`);
  };

  const res = parseExpr();
  if (i < s.length) throw new Error(`多余字符 '${s.slice(i)}'`);
  return res;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a), y = Math.abs(b);
  while (y) { const t = x % y; x = y; y = t; }
  return x || 1;
}

function CalcTool() {
  const [expr, setExpr] = useState('sin(rad(30)) + sqrt(144) * 2^3');
  const [fa, setFa] = useState({ n: 3, d: 4 });
  const [fb, setFb] = useState({ n: 5, d: 6 });
  const [fop, setFop] = useState<'+' | '-' | '*' | '/'>('+');

  const evalRes = useMemo(() => {
    try {
      const v = evalMathExpr(expr);
      return { ok: true, value: Number.isFinite(v) ? String(Number(v.toPrecision(12))) : String(v) };
    } catch (e) {
      return { ok: false, value: (e as Error).message };
    }
  }, [expr]);

  const fracRes = useMemo(() => {
    if (!fa.d || !fb.d) return '分母不能为 0';
    let rn = 0, rd = 1;
    if (fop === '+') { rn = fa.n * fb.d + fb.n * fa.d; rd = fa.d * fb.d; }
    else if (fop === '-') { rn = fa.n * fb.d - fb.n * fa.d; rd = fa.d * fb.d; }
    else if (fop === '*') { rn = fa.n * fb.n; rd = fa.d * fb.d; }
    else { if (!fb.n) return '除数不能为 0'; rn = fa.n * fb.d; rd = fa.d * fb.n; }
    if (rd < 0) { rn = -rn; rd = -rd; }
    const g = gcd(rn, rd);
    const sn = rn / g, sd = rd / g;
    return `${sn}/${sd}  (小数 ≈ ${(sn / sd).toFixed(6)})`;
  }, [fa, fb, fop]);

  return (
    <div className="tb-stack">
      <div className="tb-box">
        <div className="tb-box-hd"><span>科学表达式计算器（支持 sin/cos/tan/sqrt/ln/log/pi/e/^）</span></div>
        <div className="tb-row">
          <input className="bz-input bz-mono" value={expr} onChange={(e) => setExpr(e.target.value)} />
          <button className="bz-btn bz-btn--sm" onClick={() => evalRes.ok && copyText(evalRes.value)}>复制结果</button>
        </div>
        <div style={{ marginTop: 12, fontSize: 22 }} className="bz-mono">
          {evalRes.ok ? `= ${evalRes.value}` : <span className="tb-err">{evalRes.value}</span>}
        </div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>分数四则运算 &amp; 自动约分</span></div>
        <div className="tb-row tb-wrap">
          <input className="bz-input bz-mono" style={{ width: 70 }} type="number" value={fa.n} onChange={(e) => setFa({ ...fa, n: Number(e.target.value) })} />
          <span>/</span>
          <input className="bz-input bz-mono" style={{ width: 70 }} type="number" value={fa.d} onChange={(e) => setFa({ ...fa, d: Number(e.target.value) })} />
          <select className="bz-input" style={{ width: 66 }} value={fop} onChange={(e) => setFop(e.target.value as '+' | '-' | '*' | '/')}>
            <option value="+">+</option><option value="-">−</option><option value="*">×</option><option value="/">÷</option>
          </select>
          <input className="bz-input bz-mono" style={{ width: 70 }} type="number" value={fb.n} onChange={(e) => setFb({ ...fb, n: Number(e.target.value) })} />
          <span>/</span>
          <input className="bz-input bz-mono" style={{ width: 70 }} type="number" value={fb.d} onChange={(e) => setFb({ ...fb, d: Number(e.target.value) })} />
          <span className="bz-mono bz-tag bz-tag--jade">= {fracRes}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   2. 日期时间计算器 (datecalc)
   ============================================================ */
function DateCalcTool() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [d1, setD1] = useState(todayStr);
  const [d2, setD2] = useState('2027-01-01');
  const [baseDate, setBaseDate] = useState(todayStr);
  const [deltaDays, setDeltaDays] = useState(100);

  const diffInfo = useMemo(() => {
    const a = new Date(d1 + 'T00:00:00');
    const b = new Date(d2 + 'T00:00:00');
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const days = Math.round((b.getTime() - a.getTime()) / 86400000);
    const start = a <= b ? a : b;
    const end = a <= b ? b : a;
    let workdays = 0;
    const cur = new Date(start);
    while (cur < end && workdays < 50000) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) workdays++;
      cur.setDate(cur.getDate() + 1);
    }
    return { days, absDays: Math.abs(days), weeks: (Math.abs(days) / 7).toFixed(1), workdays };
  }, [d1, d2]);

  const targetDate = useMemo(() => {
    const d = new Date(baseDate + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + deltaDays);
    const w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return `${d.toISOString().slice(0, 10)}（星期${w}）`;
  }, [baseDate, deltaDays]);

  return (
    <div className="tb-grid-2">
      <div className="tb-box">
        <div className="tb-box-hd"><span>两个日期相隔天数</span></div>
        <div className="tb-row tb-wrap">
          <input type="date" className="bz-input" value={d1} onChange={(e) => setD1(e.target.value)} />
          <span>至</span>
          <input type="date" className="bz-input" value={d2} onChange={(e) => setD2(e.target.value)} />
        </div>
        {diffInfo && (
          <div className="tb-list" style={{ marginTop: 12 }}>
            <div className="tb-kv"><span className="tb-muted">相差天数</span><span className="bz-mono">{diffInfo.days} 天（绝对值 {diffInfo.absDays} 天）</span></div>
            <div className="tb-kv"><span className="tb-muted">约合周数</span><span className="bz-mono">{diffInfo.weeks} 周</span></div>
            <div className="tb-kv"><span className="tb-muted">工作日(周一~五)</span><span className="bz-mono">{diffInfo.workdays} 天</span></div>
          </div>
        )}
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>日期前后推算</span></div>
        <div className="tb-row tb-wrap">
          <input type="date" className="bz-input" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} />
          <input type="number" className="bz-input bz-mono" style={{ width: 110 }} value={deltaDays} onChange={(e) => setDeltaDays(Number(e.target.value))} />
          <span>天（负数为往前）</span>
        </div>
        <div style={{ marginTop: 14, fontSize: 18 }} className="bz-mono">目标日期：{targetDate}</div>
      </div>
    </div>
  );
}

/* ============================================================
   3. 中国个人所得税计算器 (tax)
   ============================================================ */
function calcAnnualIIT(taxable: number): { tax: number; rate: number; quick: number } {
  if (taxable <= 0) return { tax: 0, rate: 0, quick: 0 };
  const brackets: Array<[number, number, number]> = [
    [36000, 0.03, 0],
    [144000, 0.1, 2520],
    [300000, 0.2, 16920],
    [420000, 0.25, 31920],
    [660000, 0.3, 52920],
    [960000, 0.35, 85920],
    [Infinity, 0.45, 181920]
  ];
  for (const [cap, rate, quick] of brackets) {
    if (taxable <= cap) return { tax: Math.max(0, taxable * rate - quick), rate, quick };
  }
  return { tax: 0, rate: 0, quick: 0 };
}

function TaxTool() {
  const [monthlyGross, setMonthlyGross] = useState(20000);
  const [social, setSocial] = useState(3500);
  const [special, setSpecial] = useState(2000);

  const r = useMemo(() => {
    const annualGross = monthlyGross * 12;
    const annualSocial = social * 12;
    const annualSpecial = special * 12;
    const taxable = Math.max(0, annualGross - 60000 - annualSocial - annualSpecial);
    const iit = calcAnnualIIT(taxable);
    const annualNet = annualGross - annualSocial - iit.tax;
    return { taxable, annualTax: iit.tax, monthTax: iit.tax / 12, monthNet: annualNet / 12, annualNet, rate: iit.rate * 100 };
  }, [monthlyGross, social, special]);

  return (
    <div className="tb-stack">
      <div className="tb-grid-3">
        <label className="tb-field"><span>税前月薪 (元)</span><input type="number" className="bz-input bz-mono" value={monthlyGross} onChange={(e) => setMonthlyGross(Number(e.target.value))} /></label>
        <label className="tb-field"><span>月五险一金个人部分 (元)</span><input type="number" className="bz-input bz-mono" value={social} onChange={(e) => setSocial(Number(e.target.value))} /></label>
        <label className="tb-field"><span>月专项附加扣除 (元)</span><input type="number" className="bz-input bz-mono" value={special} onChange={(e) => setSpecial(Number(e.target.value))} /></label>
      </div>
      <div className="tb-stat-row">
        <div className="tb-stat"><small>月均税后到手</small><strong className="bz-mono">¥{r.monthNet.toFixed(2)}</strong></div>
        <div className="tb-stat"><small>月均个税</small><strong className="bz-mono">¥{r.monthTax.toFixed(2)}</strong></div>
        <div className="tb-stat"><small>全年应纳税额</small><strong className="bz-mono">¥{r.annualTax.toFixed(2)}</strong></div>
        <div className="tb-stat"><small>最高适用税率</small><strong className="bz-mono">{r.rate}%</strong></div>
        <div className="tb-stat"><small>全年税后收入</small><strong className="bz-mono">¥{r.annualNet.toFixed(2)}</strong></div>
      </div>
    </div>
  );
}

/* ============================================================
   4. 房贷 / 贷款计算器 (loan)
   ============================================================ */
function LoanTool() {
  const [wan, setWan] = useState(100);
  const [years, setYears] = useState(30);
  const [apr, setApr] = useState(3.45);

  const res = useMemo(() => {
    const P = wan * 10000;
    const n = Math.max(1, years * 12);
    const r = apr / 100 / 12;
    const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalEmi = emi * n;
    const interestEmi = totalEmi - P;

    const firstEqPrin = P / n + P * r;
    const monthlyDrop = (P / n) * r;
    const totalEqPrin = ((firstEqPrin + P / n * (1 + r)) * n) / 2;
    const interestEqPrin = totalEqPrin - P;

    const preview: Array<{ m: number; emiInt: number; emiPrin: number; eqPay: number }> = [];
    let remain = P;
    for (let m = 1; m <= Math.min(12, n); m++) {
      const iPart = remain * r;
      const pPart = emi - iPart;
      remain -= pPart;
      preview.push({ m, emiInt: iPart, emiPrin: pPart, eqPay: P / n + (P - (P / n) * (m - 1)) * r });
    }
    return { emi, interestEmi, totalEmi, firstEqPrin, monthlyDrop, interestEqPrin, totalEqPrin, preview };
  }, [wan, years, apr]);

  return (
    <div className="tb-stack">
      <div className="tb-grid-3">
        <label className="tb-field"><span>贷款总额 (万元)</span><input type="number" className="bz-input bz-mono" value={wan} onChange={(e) => setWan(Number(e.target.value))} /></label>
        <label className="tb-field"><span>贷款年限 (年)</span><input type="number" min={1} max={40} className="bz-input bz-mono" value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
        <label className="tb-field"><span>年利率 (%)</span><input type="number" step={0.05} className="bz-input bz-mono" value={apr} onChange={(e) => setApr(Number(e.target.value))} /></label>
      </div>
      <div className="tb-grid-2">
        <div className="tb-box">
          <div className="tb-box-hd"><span>等额本息（每月固定）</span></div>
          <div className="tb-list">
            <div className="tb-kv"><span className="tb-muted">每月月供</span><strong className="bz-mono">¥{res.emi.toFixed(2)}</strong></div>
            <div className="tb-kv"><span className="tb-muted">总利息</span><span className="bz-mono">¥{(res.interestEmi / 10000).toFixed(2)} 万</span></div>
            <div className="tb-kv"><span className="tb-muted">还款总额</span><span className="bz-mono">¥{(res.totalEmi / 10000).toFixed(2)} 万</span></div>
          </div>
        </div>
        <div className="tb-box">
          <div className="tb-box-hd"><span>等额本金（逐月递减）</span></div>
          <div className="tb-list">
            <div className="tb-kv"><span className="tb-muted">首月月供</span><strong className="bz-mono">¥{res.firstEqPrin.toFixed(2)}</strong></div>
            <div className="tb-kv"><span className="tb-muted">每月递减</span><span className="bz-mono">¥{res.monthlyDrop.toFixed(2)}</span></div>
            <div className="tb-kv"><span className="tb-muted">总利息</span><span className="bz-mono">¥{(res.interestEqPrin / 10000).toFixed(2)} 万</span></div>
          </div>
        </div>
      </div>
      <div className="tb-box">
        <div className="tb-box-hd"><span>前 12 期还款对比预览</span></div>
        <div className="tb-list bz-mono" style={{ maxHeight: 220, overflow: 'auto' }}>
          {res.preview.map((row) => (
            <div key={row.m} className="tb-kv">
              <span className="tb-muted">第 {row.m} 期</span>
              <span>本息: 本 ¥{row.emiPrin.toFixed(0)} + 息 ¥{row.emiInt.toFixed(0)}</span>
              <span>等额本金: ¥{row.eqPay.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   5. 地图坐标系转换 WGS84 ⇄ GCJ02 ⇄ BD09 (coordinate)
   ============================================================ */
const PI = Math.PI;
const A_AXIS = 6378245.0;
const EE = 0.00669342162296594323;

function outOfChina(lng: number, lat: number): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x: number, y: number): number {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLng(x: number, y: number): number {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0;
  return ret;
}

function wgs84ToGcj02(lng: number, lat: number): [number, number] {
  if (outOfChina(lng, lat)) return [lng, lat];
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((A_AXIS * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((A_AXIS / sqrtMagic) * Math.cos(radLat) * PI);
  return [lng + dLng, lat + dLat];
}

function gcj02ToWgs84(lng: number, lat: number): [number, number] {
  const [glng, glat] = wgs84ToGcj02(lng, lat);
  return [lng * 2 - glng, lat * 2 - glat];
}

function gcj02ToBd09(lng: number, lat: number): [number, number] {
  const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * PI * 3000.0 / 180.0);
  const theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * PI * 3000.0 / 180.0);
  return [z * Math.cos(theta) + 0.0065, z * Math.sin(theta) + 0.006];
}

function bd09ToGcj02(lng: number, lat: number): [number, number] {
  const x = lng - 0.0065, y = lat - 0.006;
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * PI * 3000.0 / 180.0);
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * PI * 3000.0 / 180.0);
  return [z * Math.cos(theta), z * Math.sin(theta)];
}

function CoordinateTool() {
  const [srcType, setSrcType] = useState<'WGS84' | 'GCJ02' | 'BD09'>('WGS84');
  const [lng, setLng] = useState(116.397128);
  const [lat, setLat] = useState(39.916527);

  const res = useMemo(() => {
    let gcj: [number, number];
    let wgs: [number, number];
    let bd: [number, number];
    if (srcType === 'WGS84') {
      wgs = [lng, lat];
      gcj = wgs84ToGcj02(lng, lat);
      bd = gcj02ToBd09(...gcj);
    } else if (srcType === 'GCJ02') {
      gcj = [lng, lat];
      wgs = gcj02ToWgs84(lng, lat);
      bd = gcj02ToBd09(lng, lat);
    } else {
      bd = [lng, lat];
      gcj = bd09ToGcj02(lng, lat);
      wgs = gcj02ToWgs84(...gcj);
    }
    return { wgs, gcj, bd };
  }, [srcType, lng, lat]);

  const fmt = ([x, y]: [number, number]) => `${x.toFixed(6)}, ${y.toFixed(6)}`;

  return (
    <div className="tb-stack">
      <div className="tb-grid-3">
        <label className="tb-field">
          <span>输入坐标系</span>
          <select className="bz-input" value={srcType} onChange={(e) => setSrcType(e.target.value as 'WGS84' | 'GCJ02' | 'BD09')}>
            <option value="WGS84">WGS84（GPS / 国际）</option>
            <option value="GCJ02">GCJ02（高德 / 腾讯）</option>
            <option value="BD09">BD09（百度地图）</option>
          </select>
        </label>
        <label className="tb-field"><span>经度 Longitude</span><input type="number" step={0.0001} className="bz-input bz-mono" value={lng} onChange={(e) => setLng(Number(e.target.value))} /></label>
        <label className="tb-field"><span>纬度 Latitude</span><input type="number" step={0.0001} className="bz-input bz-mono" value={lat} onChange={(e) => setLat(Number(e.target.value))} /></label>
      </div>
      <div className="tb-box">
        <div className="tb-list">
          {([
            ['WGS84 (GPS)', fmt(res.wgs)],
            ['GCJ02 (高德/腾讯)', fmt(res.gcj)],
            ['BD09 (百度)', fmt(res.bd)]
          ] as const).map(([k, v]) => (
            <div key={k} className="tb-kv">
              <span className="tb-muted" style={{ minWidth: 140 }}>{k}</span>
              <span className="bz-mono" style={{ flex: 1 }}>{v}</span>
              <button className="bz-btn bz-btn--sm" onClick={() => copyText(v)}>复制</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   6. 全能单位转换器 (unit)
   ============================================================ */
const UNIT_GROUPS: Record<string, { label: string; units: Array<{ id: string; name: string; toBase: (v: number) => number; fromBase: (v: number) => number }> }> = {
  length: {
    label: '长度',
    units: [
      { id: 'mm', name: '毫米 (mm)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'cm', name: '厘米 (cm)', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      { id: 'm', name: '米 (m)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'km', name: '千米 (km)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'in', name: '英寸 (in)', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
      { id: 'ft', name: '英尺 (ft)', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { id: 'mi', name: '英里 (mi)', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 }
    ]
  },
  mass: {
    label: '重量',
    units: [
      { id: 'g', name: '克 (g)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'jin', name: '市斤 (斤)', toBase: (v) => v * 0.5, fromBase: (v) => v / 0.5 },
      { id: 'kg', name: '千克 (kg)', toBase: (v) => v, fromBase: (v) => v },
      { id: 't', name: '吨 (t)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'lb', name: '磅 (lb)', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
      { id: 'oz', name: '盎司 (oz)', toBase: (v) => v * 0.02834952, fromBase: (v) => v / 0.02834952 }
    ]
  },
  temp: {
    label: '温度',
    units: [
      { id: 'C', name: '摄氏度 (°C)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'F', name: '华氏度 (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: 'K', name: '开尔文 (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 }
    ]
  },
  storage: {
    label: '数据存储',
    units: [
      { id: 'B', name: 'Byte (B)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'KB', name: 'KiB (1024)', toBase: (v) => v * 1024, fromBase: (v) => v / 1024 },
      { id: 'MB', name: 'MiB', toBase: (v) => v * 1024 ** 2, fromBase: (v) => v / 1024 ** 2 },
      { id: 'GB', name: 'GiB', toBase: (v) => v * 1024 ** 3, fromBase: (v) => v / 1024 ** 3 },
      { id: 'TB', name: 'TiB', toBase: (v) => v * 1024 ** 4, fromBase: (v) => v / 1024 ** 4 }
    ]
  },
  speed: {
    label: '速度',
    units: [
      { id: 'ms', name: '米/秒 (m/s)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kmh', name: '千米/时 (km/h)', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
      { id: 'mph', name: '英里/时 (mph)', toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 },
      { id: 'kn', name: '节 (knot)', toBase: (v) => v * 0.514444, fromBase: (v) => v / 0.514444 }
    ]
  }
};

function UnitTool() {
  const [groupKey, setGroupKey] = useState('length');
  const group = UNIT_GROUPS[groupKey];
  const [unitId, setUnitId] = useState('m');
  const [val, setVal] = useState(100);

  const curUnit = group.units.find((u) => u.id === unitId) || group.units[0];
  const baseVal = curUnit.toBase(val);

  return (
    <div className="tb-stack">
      <div className="tb-row tb-wrap">
        {Object.entries(UNIT_GROUPS).map(([k, g]) => (
          <button
            key={k}
            className={`bz-btn bz-btn--sm ${groupKey === k ? 'bz-btn--primary' : ''}`}
            onClick={() => { setGroupKey(k); setUnitId(g.units[0].id); }}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="tb-row">
        <input type="number" className="bz-input bz-mono" value={val} onChange={(e) => setVal(Number(e.target.value))} />
        <select className="bz-input" style={{ maxWidth: 180 }} value={curUnit.id} onChange={(e) => setUnitId(e.target.value)}>
          {group.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <div className="tb-box">
        <div className="tb-list">
          {group.units.map((u) => {
            const converted = Number(u.fromBase(baseVal).toPrecision(10));
            return (
              <div key={u.id} className="tb-kv">
                <span className="tb-muted" style={{ minWidth: 130 }}>{u.name}</span>
                <span className="bz-mono" style={{ flex: 1 }}>{converted}</span>
                <button className="bz-btn bz-btn--sm" onClick={() => copyText(String(converted))}>复制</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   7. 人民币大写 & 硬盘整数分区计算 (daxie)
   ============================================================ */
function toRmbUpper(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0 || amount >= 1e12) return '请输入 0 ~ 1 万亿之间的金额';
  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const radices = ['', '拾', '佰', '仟'];
  const bigRadices = ['', '万', '亿'];
  const intPart = Math.floor(amount);
  const cents = Math.round((amount - intPart) * 100);
  const jiao = Math.floor(cents / 10);
  const fen = cents % 10;
  let out = '';
  if (intPart === 0) {
    out = '零元';
  } else {
    const str = String(intPart);
    let zeroCount = 0;
    for (let i = 0; i < str.length; i++) {
      const p = str.length - 1 - i;
      const d = Number(str[i]);
      const q = Math.floor(p / 4);
      const m = p % 4;
      if (d === 0) {
        zeroCount++;
      } else {
        if (zeroCount > 0) out += '零';
        zeroCount = 0;
        out += digits[d] + radices[m];
      }
      if (m === 0 && zeroCount < 4) out += bigRadices[q];
    }
    out += '元';
  }
  if (jiao === 0 && fen === 0) out += '整';
  else {
    if (jiao > 0) out += digits[jiao] + '角';
    else if (intPart > 0) out += '零';
    if (fen > 0) out += digits[fen] + '分';
  }
  return out;
}

function DaxieTool() {
  const [money, setMoney] = useState(12345.67);
  const [gb, setGb] = useState(200);
  const upper = useMemo(() => toRmbUpper(money), [money]);

  // Windows NTFS cylinder alignment formula
  const ntfsMb = Math.ceil((Math.ceil((gb * 1024 * 1024) / 8032.5) * 8032.5) / 1024);
  const fat32Mb = (gb - 1) * 4 + 1024 * gb;

  return (
    <div className="tb-grid-2">
      <div className="tb-box">
        <div className="tb-box-hd"><span>数字金额 → 财务人民币大写</span></div>
        <div className="tb-row">
          <input type="number" step={0.01} className="bz-input bz-mono" value={money} onChange={(e) => setMoney(Number(e.target.value))} />
          <button className="bz-btn bz-btn--primary bz-btn--sm" onClick={() => copyText(upper)}>复制大写</button>
        </div>
        <div style={{ marginTop: 14, fontSize: 20, color: 'var(--bz-lamp-hi)' }}>{upper}</div>
      </div>

      <div className="tb-box">
        <div className="tb-box-hd"><span>Windows 硬盘整数分区计算</span></div>
        <div className="tb-row">
          <input type="number" min={1} max={16000} className="bz-input bz-mono" value={gb} onChange={(e) => setGb(Number(e.target.value))} />
          <span>GB 目标容量</span>
        </div>
        <div className="tb-list" style={{ marginTop: 12 }}>
          <div className="tb-kv"><span className="tb-muted">NTFS 建议输入</span><strong className="bz-mono">{ntfsMb} MB</strong></div>
          <div className="tb-kv"><span className="tb-muted">FAT32 建议输入</span><strong className="bz-mono">{fat32Mb} MB</strong></div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   8. 纸箱尺寸与快递材积重计算 (boxsize)
   ============================================================ */
function BoxSizeTool() {
  const [l, setL] = useState(40);
  const [w, setW] = useState(30);
  const [h, setH] = useState(25);
  const [qty, setQty] = useState(1);

  const volCm3 = l * w * h;
  const volM3 = (volCm3 / 1e6) * qty;
  const areaM2 = ((2 * (l * w + l * h + w * h)) / 10000) * qty;
  const dim5000 = (volCm3 / 5000) * qty;
  const dim6000 = (volCm3 / 6000) * qty;

  return (
    <div className="tb-stack">
      <div className="tb-grid-2">
        <label className="tb-field"><span>长 L (cm)</span><input type="number" className="bz-input bz-mono" value={l} onChange={(e) => setL(Number(e.target.value))} /></label>
        <label className="tb-field"><span>宽 W (cm)</span><input type="number" className="bz-input bz-mono" value={w} onChange={(e) => setW(Number(e.target.value))} /></label>
        <label className="tb-field"><span>高 H (cm)</span><input type="number" className="bz-input bz-mono" value={h} onChange={(e) => setH(Number(e.target.value))} /></label>
        <label className="tb-field"><span>箱数</span><input type="number" min={1} className="bz-input bz-mono" value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} /></label>
      </div>
      <div className="tb-stat-row">
        <div className="tb-stat"><small>总体积 (CBM)</small><strong className="bz-mono">{volM3.toFixed(4)} m³</strong></div>
        <div className="tb-stat"><small>表面积</small><strong className="bz-mono">{areaM2.toFixed(3)} m²</strong></div>
        <div className="tb-stat"><small>国际快递抛重 (÷5000)</small><strong className="bz-mono">{dim5000.toFixed(2)} kg</strong></div>
        <div className="tb-stat"><small>国内快递抛重 (÷6000)</small><strong className="bz-mono">{dim6000.toFixed(2)} kg</strong></div>
      </div>
    </div>
  );
}

export default function CalcToolsPanel({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'calc': return <CalcTool />;
    case 'datecalc': return <DateCalcTool />;
    case 'tax': return <TaxTool />;
    case 'loan': return <LoanTool />;
    case 'coordinate': return <CoordinateTool />;
    case 'unit': return <UnitTool />;
    case 'daxie': return <DaxieTool />;
    case 'boxsize': return <BoxSizeTool />;
    default: return <CalcTool />;
  }
}
