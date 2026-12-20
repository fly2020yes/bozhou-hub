import { useMemo, useState } from 'react';
import type { RouteId } from '../types/hub';

interface UrlParserPageProps {
  onNavigate: (route: RouteId) => void;
  onToast: (msg: string) => void;
}

function decodeBase64Utf8(b64: string): string {
  const bin = window.atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function parseDownloadLink(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 迅雷 thunder://
  if (/^thunder:\/\//i.test(trimmed)) {
    try {
      const decoded = decodeBase64Utf8(trimmed.slice('thunder://'.length));
      const real = decoded.replace(/^AA/, '').replace(/ZZ$/, '');
      return {
        kind: '迅雷加密链接 (Thunder)',
        resolvedUrl: real,
        details: [{ k: '协议剥离', v: 'AA ... ZZ -> 真实直链' }]
      };
    } catch {
      return { kind: '迅雷链接（解码失败）', resolvedUrl: trimmed, details: [] };
    }
  }

  // 快车 flashget://
  if (/^flashget:\/\//i.test(trimmed)) {
    try {
      const payload = trimmed.slice('flashget://'.length).split('&')[0];
      const decoded = decodeBase64Utf8(payload).replace(/^\[FLASHGET\]/, '').replace(/\[FLASHGET\]$/, '');
      return {
        kind: '快车加密链接 (FlashGet)',
        resolvedUrl: decoded,
        details: [{ k: '协议剥离', v: '[FLASHGET] -> 真实直链' }]
      };
    } catch {
      return { kind: '快车链接（解码失败）', resolvedUrl: trimmed, details: [] };
    }
  }

  // 旋风 qqdl://
  if (/^qqdl:\/\//i.test(trimmed)) {
    try {
      const decoded = decodeBase64Utf8(trimmed.slice('qqdl://'.length));
      return {
        kind: 'QQ 旋风链接 (QQDL)',
        resolvedUrl: decoded,
        details: [{ k: '编码格式', v: 'Base64 -> 真实直链' }]
      };
    } catch {
      return { kind: 'QQ 旋风链接（解码失败）', resolvedUrl: trimmed, details: [] };
    }
  }

  // Magnet 磁力链
  if (/^magnet:\?/i.test(trimmed)) {
    const params = new URLSearchParams(trimmed.slice('magnet:?'.length));
    const xt = params.get('xt') ?? '';
    const dn = params.get('dn') ?? '未提供文件名';
    const trackers = params.getAll('tr');
    const hash = xt.replace(/^urn:btih:/i, '');
    return {
      kind: '磁力链接 (Magnet URI)',
      resolvedUrl: trimmed,
      details: [
        { k: '显示名称 (dn)', v: dn },
        { k: 'InfoHash (xt)', v: hash || '未识别' },
        { k: 'Tracker 数量', v: `${trackers.length} 个` }
      ]
    };
  }

  // 标准 HTTP(S) URL
  try {
    const u = new URL(trimmed);
    const details: Array<{ k: string; v: string }> = [
      { k: '协议 / 主机', v: `${u.protocol}//${u.host}` },
      { k: '路径 (Pathname)', v: decodeURIComponent(u.pathname) }
    ];
    u.searchParams.forEach((v, k) => {
      details.push({ k: `参数 · ${k}`, v });
    });
    return {
      kind: '标准 HTTP(S) 链接',
      resolvedUrl: decodeURIComponent(trimmed),
      details
    };
  } catch {
    return {
      kind: '无法识别的链接格式',
      resolvedUrl: trimmed,
      details: [{ k: '提示', v: '请输入 http(s)://、thunder://、flashget://、qqdl:// 或 magnet:? 链接' }]
    };
  }
}

const SPEED_TEST_FILES = [
  { name: 'Cloudflare 10MB 测速包', size: '10 MB', url: 'https://speed.cloudflare.com/__down?bytes=10485760' },
  { name: 'Cloudflare 100MB 测速包', size: '100 MB', url: 'https://speed.cloudflare.com/__down?bytes=104857600' },
  { name: 'Hetzner 100MB 欧洲节点', size: '100 MB', url: 'https://fsn1-speed.hetzner.com/100MB.bin' }
];

export function UrlParserPage({ onNavigate, onToast }: UrlParserPageProps) {
  const [rawLink, setRawLink] = useState(
    'thunder://QUFodHRwczovL3NwZWVkLmNsb3VkZmxhcmUuY29tL19fZG93bj9ieXRlcz0xMDQ4NTc2MFpa'
  );

  const parsed = useMemo(() => parseDownloadLink(rawLink), [rawLink]);

  const copyResolved = async () => {
    if (!parsed) return;
    try {
      await navigator.clipboard.writeText(parsed.resolvedUrl);
      onToast('已复制解析后的真实链接');
    } catch {
      onToast('复制失败，请手动复制');
    }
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
            <span>网盘与下载</span>
            <i>/</i>
            <span>下载链接解析</span>
          </div>
          <h1 className="bz-h1">
            下载链接解析与测速 <em>LINK PARSER</em>
          </h1>
          <div className="bz-sub">
            纯本地解码迅雷 / 快车 / 旋风专用链，拆解 HTTP Query 与 Magnet 磁力信息，附标准测速文件
          </div>
        </div>

        <div className="bz-header-r">
          <button
            type="button"
            className="bz-btn"
            onClick={() =>
              setRawLink(
                'magnet:?xt=urn:btih:0123456789ABCDEF0123456789ABCDEF01234567&dn=Bozhou-Sample-Archive.iso&tr=udp://tracker.opentrackr.org:1337/announce'
              )
            }
          >
            试个磁力链
          </button>
          <button type="button" className="bz-btn bz-btn--primary" onClick={copyResolved}>
            复制解析结果
          </button>
        </div>
      </header>

      <section className="bz-split">
        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">待解析链接</h2>
            <span>THUNDER · MAGNET · URL</span>
          </div>
          <textarea
            className="bz-textarea"
            style={{ minHeight: 160 }}
            value={rawLink}
            onChange={(e) => setRawLink(e.target.value)}
            placeholder="粘贴 thunder://、flashget://、qqdl://、magnet:? 或带参数的 URL…"
          />

          <div className="bz-panel-h" style={{ marginTop: 22, marginBottom: 10 }}>
            <h2 className="bz-h3">标准宽带测速测试文件</h2>
            <span>DOWNLOAD TEST FILES</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {SPEED_TEST_FILES.map((f) => (
              <a
                key={f.name}
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bz-card bz-card--link"
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textDecoration: 'none',
                  color: 'inherit'
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{f.name}</div>
                  <div className="bz-muted">{f.url}</div>
                </div>
                <span className="bz-tag bz-tag--jade">{f.size}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="bz-card">
          <div className="bz-panel-h">
            <h2 className="bz-h3">解析结果</h2>
            <span>{parsed ? parsed.kind : 'EMPTY'}</span>
          </div>

          {parsed ? (
            <>
              <label className="bz-label">真实链接 / 规范化输出</label>
              <pre className="bz-code-pre" style={{ marginBottom: 18 }}>
                {parsed.resolvedUrl}
              </pre>

              {parsed.details.length > 0 && (
                <div className="bz-table-wrap" style={{ marginTop: 0 }}>
                  <table className="bz-table">
                    <thead>
                      <tr>
                        <th style={{ width: '36%' }}>字段</th>
                        <th>解析值</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.details.map((row, idx) => (
                        <tr key={`${row.k}-${idx}`}>
                          <td style={{ color: 'var(--bz-ink)' }}>{row.k}</td>
                          <td className="bz-num" style={{ wordBreak: 'break-all' }}>
                            {row.v}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <p className="bz-muted">在左侧输入任意下载链接即可实时查看解码与参数拆解结果。</p>
          )}
        </div>
      </section>
    </>
  );
}
