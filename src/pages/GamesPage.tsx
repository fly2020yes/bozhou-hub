import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { RouteId } from '../types/hub';

interface GamesPageProps {
  onNavigate: (route: RouteId) => void;
}

type GameTab = '2048' | 'minesweeper';
type Dir = 'up' | 'down' | 'left' | 'right';

function spawnTile(arr: number[]) {
  const empty: number[] = [];
  for (let i = 0; i < 16; i += 1) {
    if (arr[i] === 0) empty.push(i);
  }
  if (!empty.length) return;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  arr[pick] = Math.random() < 0.9 ? 2 : 4;
}

function createInitial2048(): number[] {
  const board = Array(16).fill(0);
  spawnTile(board);
  spawnTile(board);
  return board;
}

function slideLine(line: number[]) {
  const compact = line.filter((v) => v !== 0);
  const res: number[] = [];
  let gained = 0;
  for (let i = 0; i < compact.length; i += 1) {
    if (compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      res.push(merged);
      gained += merged;
      i += 1;
    } else {
      res.push(compact[i]);
    }
  }
  while (res.length < 4) res.push(0);
  return { res, gained };
}

function hasMovesLeft(board: number[]) {
  if (board.includes(0)) return true;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const v = board[r * 4 + c];
      if (c < 3 && v === board[r * 4 + c + 1]) return true;
      if (r < 3 && v === board[(r + 1) * 4 + c]) return true;
    }
  }
  return false;
}

interface MineCell {
  mine: boolean;
  open: boolean;
  flag: boolean;
  adj: number;
}

function createMineBoard(size = 9, mines = 10): MineCell[] {
  const cells: MineCell[] = Array.from({ length: size * size }, () => ({
    mine: false,
    open: false,
    flag: false,
    adj: 0
  }));
  let placed = 0;
  while (placed < mines) {
    const idx = Math.floor(Math.random() * cells.length);
    if (!cells[idx].mine) {
      cells[idx].mine = true;
      placed += 1;
    }
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      let count = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && cells[nr * size + nc].mine) {
            count += 1;
          }
        }
      }
      cells[r * size + c].adj = count;
    }
  }
  return cells;
}

export function GamesPage({ onNavigate }: GamesPageProps) {
  const [tab, setTab] = useState<GameTab>('2048');

  // 2048 状态
  const [board, setBoard] = useState<number[]>(() => createInitial2048());
  const [history, setHistory] = useState<Array<{ board: number[]; score: number }>>([]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useLocalStorage<number>('bozhou.2048.best', 0);
  const [moves, setMoves] = useState(0);
  const [status2048, setStatus2048] = useState('使用方向键 / WASD 或下方按键开始合并');
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // 扫雷状态
  const [msCells, setMsCells] = useState<MineCell[]>(() => createMineBoard(9, 10));
  const [msState, setMsState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [flagMode, setFlagMode] = useState(false);

  const doMove = useCallback(
    (dir: Dir) => {
      setBoard((cur) => {
        const next = cur.slice();
        let gain = 0;
        for (let i = 0; i < 4; i += 1) {
          const idxs: number[] = [];
          for (let j = 0; j < 4; j += 1) {
            if (dir === 'left') idxs.push(i * 4 + j);
            else if (dir === 'right') idxs.push(i * 4 + (3 - j));
            else if (dir === 'up') idxs.push(j * 4 + i);
            else idxs.push((3 - j) * 4 + i);
          }
          const line = idxs.map((k) => next[k]);
          const { res, gained } = slideLine(line);
          gain += gained;
          idxs.forEach((k, p) => {
            next[k] = res[p];
          });
        }

        const changed = next.some((v, idx) => v !== cur[idx]);
        if (!changed) {
          setStatus2048('该方向无法移动，试试其他方向');
          return cur;
        }

        setHistory((prev) => [...prev.slice(-9), { board: cur.slice(), score }]);
        spawnTile(next);
        const nextScore = score + gain;
        setScore(nextScore);
        if (nextScore > best) setBest(nextScore);
        setMoves((m) => m + 1);

        if (next.includes(2048)) {
          setStatus2048('恭喜合成 2048！暖灯已点亮，可继续冲击更高分');
        } else if (!hasMovesLeft(next)) {
          setStatus2048('棋盘已满且无可合并方块，点击「新开一局」或「撤销一步」');
        } else {
          setStatus2048(gain > 0 ? `合并成功 +${gain}` : '已移动');
        }
        return next;
      });
    },
    [score, best, setBest]
  );

  useEffect(() => {
    if (tab !== '2048') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const map: Record<string, Dir> = {
        ArrowUp: 'up',
        w: 'up',
        W: 'up',
        ArrowDown: 'down',
        s: 'down',
        S: 'down',
        ArrowLeft: 'left',
        a: 'left',
        A: 'left',
        ArrowRight: 'right',
        d: 'right',
        D: 'right'
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        doMove(dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, doMove]);

  const restart2048 = () => {
    setBoard(createInitial2048());
    setHistory([]);
    setScore(0);
    setMoves(0);
    setStatus2048('新局已开始');
  };

  const undo2048 = () => {
    if (!history.length) {
      setStatus2048('暂无可撤销步数');
      return;
    }
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setBoard(last.board);
    setScore(last.score);
    setMoves((m) => Math.max(0, m - 1));
    setStatus2048('已撤销上一步');
  };

  const restartMine = () => {
    setMsCells(createMineBoard(9, 10));
    setMsState('playing');
  };

  const openMineCell = (idx: number) => {
    if (msState !== 'playing') return;
    const next = msCells.map((c) => ({ ...c }));
    const cell = next[idx];
    if (cell.open) return;

    if (flagMode) {
      cell.flag = !cell.flag;
      setMsCells(next);
      return;
    }
    if (cell.flag) return;

    if (cell.mine) {
      next.forEach((c) => {
        if (c.mine) c.open = true;
      });
      setMsCells(next);
      setMsState('lost');
      return;
    }

    const queue = [idx];
    const size = 9;
    while (queue.length) {
      const cur = queue.shift()!;
      if (next[cur].open || next[cur].flag) continue;
      next[cur].open = true;
      if (next[cur].adj === 0) {
        const r = Math.floor(cur / size);
        const c = cur % size;
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
              const ni = nr * size + nc;
              if (!next[ni].open && !next[ni].mine) queue.push(ni);
            }
          }
        }
      }
    }

    const safeLeft = next.filter((c) => !c.mine && !c.open).length;
    setMsCells(next);
    if (safeLeft === 0) setMsState('won');
  };

  const toggleFlag = (e: React.MouseEvent, idx: number) => {
    e.preventDefault();
    if (msState !== 'playing') return;
    setMsCells((prev) =>
      prev.map((c, i) => (i === idx && !c.open ? { ...c, flag: !c.flag } : c))
    );
  };

  const flaggedCount = msCells.filter((c) => c.flag).length;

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
            <span>网页小游戏</span>
            <i>/</i>
            <span>{tab === '2048' ? '2048 实机试玩' : '经典扫雷 9×9'}</span>
          </div>
          <h1 className="bz-h1">
            网页小游戏中心 <em>ARCADE HUB</em>
          </h1>
          <div className="bz-sub">
            插件化小游戏架构，零广告、纯本地即时畅玩，最高分保存在当前浏览器
          </div>
        </div>

        <div className="bz-header-r">
          {tab === '2048' ? (
            <>
              <button type="button" className="bz-btn" onClick={undo2048}>
                撤销一步 ({history.length})
              </button>
              <button type="button" className="bz-btn bz-btn--primary" onClick={restart2048}>
                新开一局
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={flagMode ? 'bz-btn bz-btn--lamp' : 'bz-btn'}
                onClick={() => setFlagMode((v) => !v)}
              >
                {flagMode ? '⚑ 插旗模式：开' : '⚑ 插旗模式：关'}
              </button>
              <button type="button" className="bz-btn bz-btn--primary" onClick={restartMine}>
                重置雷区
              </button>
            </>
          )}
        </div>
      </header>

      <div className="bz-toolbar">
        <div className="bz-tabs">
          <button
            type="button"
            className={tab === '2048' ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setTab('2048')}
          >
            2048 · 墨夜青瓷版
          </button>
          <button
            type="button"
            className={tab === 'minesweeper' ? 'bz-tab on' : 'bz-tab'}
            onClick={() => setTab('minesweeper')}
          >
            经典扫雷 · 9×9 (10 雷)
          </button>
        </div>
      </div>

      <section className="bz-split">
        <div className="bz-card">
          {tab === '2048' ? (
            <div className="gm-stage">
              <div
                style={{
                  width: 368,
                  maxWidth: '100%',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 10,
                  marginBottom: 16
                }}
              >
                <div className="bz-card" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div className="bz-kpi-lbl">当前得分</div>
                  <div className="bz-num" style={{ fontSize: 20, fontWeight: 700, color: 'var(--bz-jade)', marginTop: 4 }}>
                    {score}
                  </div>
                </div>
                <div className="bz-card" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div className="bz-kpi-lbl">历史最佳</div>
                  <div className="bz-num" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {best}
                  </div>
                </div>
                <div className="bz-card" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div className="bz-kpi-lbl">步数</div>
                  <div className="bz-num" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {moves}
                  </div>
                </div>
              </div>

              <div
                className="gm-board"
                tabIndex={0}
                aria-label="2048 游戏棋盘"
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  touchStart.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  if (!touchStart.current) return;
                  const t = e.changedTouches[0];
                  const dx = t.clientX - touchStart.current.x;
                  const dy = t.clientY - touchStart.current.y;
                  touchStart.current = null;
                  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
                  if (Math.abs(dx) > Math.abs(dy)) {
                    doMove(dx > 0 ? 'right' : 'left');
                  } else {
                    doMove(dy > 0 ? 'down' : 'up');
                  }
                }}
              >
                {board.map((v, i) => (
                  <div key={i} className={`gm-cell v${v > 2048 ? 2048 : v}`}>
                    {v === 0 ? '' : v}
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 18,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  flexWrap: 'wrap',
                  justifyContent: 'center'
                }}
              >
                <div className="gm-pad">
                  <div />
                  <button type="button" className="gm-key" onClick={() => doMove('up')}>
                    ↑
                  </button>
                  <div />
                  <button type="button" className="gm-key" onClick={() => doMove('left')}>
                    ←
                  </button>
                  <button type="button" className="gm-key" onClick={() => doMove('down')}>
                    ↓
                  </button>
                  <button type="button" className="gm-key" onClick={() => doMove('right')}>
                    →
                  </button>
                </div>
                <div className="bz-muted" style={{ maxWidth: 220 }}>
                  支持全局 ↑↓←→ / WASD 键盘操作与手机滑动
                  <div style={{ marginTop: 6, color: 'var(--bz-ink-2)' }}>{status2048}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="gm-stage">
              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  alignItems: 'center',
                  marginBottom: 14,
                  fontSize: 13
                }}
              >
                <span className="bz-tag bz-tag--jade">剩余雷数：{Math.max(0, 10 - flaggedCount)}</span>
                <span className="bz-tag">
                  状态：
                  {msState === 'playing'
                    ? '排雷中'
                    : msState === 'won'
                      ? '排雷胜利！'
                      : '触发地雷'}
                </span>
              </div>

              <div className="ms-grid">
                {msCells.map((cell, idx) => {
                  const cls = [
                    'ms-cell',
                    cell.open ? 'is-open' : '',
                    cell.flag && !cell.open ? 'is-flag' : '',
                    cell.open && cell.mine ? 'is-mine' : '',
                    cell.open && !cell.mine && cell.adj > 0 ? `n${Math.min(4, cell.adj)}` : ''
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={cls}
                      onClick={() => openMineCell(idx)}
                      onContextMenu={(e) => toggleFlag(e, idx)}
                    >
                      {cell.open
                        ? cell.mine
                          ? '✦'
                          : cell.adj > 0
                            ? cell.adj
                            : ''
                        : cell.flag
                          ? '⚑'
                          : ''}
                    </button>
                  );
                })}
              </div>

              <p className="bz-muted" style={{ marginTop: 14 }}>
                左键翻开格子，右键（或开启右上角插旗模式）标记地雷。
              </p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="bz-card">
            <div className="bz-panel-h">
              <h2 className="bz-h3">小游戏插件目录</h2>
              <span>MODULAR</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className={tab === '2048' ? 'bz-card bz-card--link bz-card--hot' : 'bz-card bz-card--link'}
                style={{ textAlign: 'left', padding: '12px 14px' }}
                onClick={() => setTab('2048')}
              >
                <div className="bz-card-head" style={{ marginBottom: 4 }}>
                  <span className="bz-ic bz-ic--on">2K</span>
                  <span className="bz-card-title">2048 · 墨夜青瓷版</span>
                  <span className="bz-tag bz-tag--jade">已上线</span>
                </div>
                <p>支持键盘、触控滑动、10 步撤销与本地最高分保存。</p>
              </button>

              <button
                type="button"
                className={tab === 'minesweeper' ? 'bz-card bz-card--link bz-card--hot' : 'bz-card bz-card--link'}
                style={{ textAlign: 'left', padding: '12px 14px' }}
                onClick={() => setTab('minesweeper')}
              >
                <div className="bz-card-head" style={{ marginBottom: 4 }}>
                  <span className="bz-ic bz-ic--on">MS</span>
                  <span className="bz-card-title">经典扫雷 · 9×9</span>
                  <span className="bz-tag bz-tag--jade">已上线</span>
                </div>
                <p>零延迟开格、空白区域自动递归展开与插旗标记。</p>
              </button>

              <div className="bz-card" style={{ padding: '12px 14px', opacity: 0.72 }}>
                <div className="bz-card-head" style={{ marginBottom: 4 }}>
                  <span className="bz-ic">SD</span>
                  <span className="bz-card-title">极简数独 / 俄罗斯方块</span>
                  <span className="bz-tag">后续扩展位</span>
                </div>
                <p>后续按相同插件接口追加即可，共用一套墨夜青瓷样式与导航。</p>
              </div>
            </div>
          </div>

          <div className="bz-card">
            <div className="bz-panel-h">
              <h2 className="bz-h3">2048 配色阶梯说明</h2>
              <span>v1.0</span>
            </div>
            <p>
              低值块 <span className="bz-num" style={{ color: 'var(--bz-ink)' }}>2–16</span> 沉入深海蓝底，
              中值块 <span className="bz-num" style={{ color: 'var(--bz-jade)' }}>32–512</span> 逐级点亮青瓷渐变，
              合成 <span className="bz-num" style={{ color: 'var(--bz-lamp)' }}>1024 / 2048</span> 时点亮暖灯金芒。
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
