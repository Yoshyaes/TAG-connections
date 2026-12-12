import { useLayoutEffect, useState } from 'react';

// Visual pass B6 (decision 3: on for everyone): threads of light. A thin
// glowing line joins the selected tiles in the order they were picked, with
// a small star on each, so a guess is drawn as a constellation before it is
// submitted. Purely decorative: pointer-events none, aria-hidden, and it
// reads the same selection usePuzzle already keeps (in pick order).
//
// Motion: each new thread draws itself from the last star to the new one,
// and the new star twinkles in. A wrong guess flashes the threads ember and
// they snap back to cyan when the board unlocks. Under reduced motion the
// threads and stars simply appear (CSS turns the animations off).

// Anchor: the tile's top-right corner, inset, so the line never crosses
// the words. Layout offsets (not getBoundingClientRect) so a tile's own
// pick animation (scale) does not move its star.
const INSET = 7;

function measure(host, grid, ids) {
  if (!host || !grid) return [];
  const pts = [];
  for (const id of ids) {
    const tile = grid.querySelector(`[data-tile-id="${String(id)}"]`);
    if (!tile) continue;
    let x = tile.offsetLeft + tile.offsetWidth - INSET;
    let y = tile.offsetTop + INSET;
    // offsetLeft/Top are relative to the nearest positioned ancestor; walk
    // up to the host if the grid itself sits in between.
    let p = tile.offsetParent;
    while (p && p !== host) {
      x += p.offsetLeft;
      y += p.offsetTop;
      p = p.offsetParent;
    }
    pts.push({ id: String(id), x, y });
  }
  return pts;
}

function starPath(cx, cy, r) {
  const k = r * 0.32;
  return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`;
}

export default function Threads({ hostRef, gridRef, selectedIds, layoutKey, wrong = false, hidden = false }) {
  const [state, setState] = useState({ pts: [], w: 0, h: 0 });

  useLayoutEffect(() => {
    const host = hostRef.current;
    const grid = gridRef.current;
    if (!host || !grid) return undefined;
    const run = () => {
      setState({ pts: measure(host, grid, selectedIds), w: host.offsetWidth, h: host.offsetHeight });
    };
    run();
    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(run);
      ro.observe(grid);
    }
    return () => { if (ro) ro.disconnect(); };
  }, [hostRef, gridRef, selectedIds, layoutKey]);

  const { pts, w, h } = state;
  if (hidden || pts.length === 0 || !w) return null;

  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    segs.push({ key: `${a.id}-${b.id}`, a, b, len: Math.hypot(b.x - a.x, b.y - a.y) });
  }

  return (
    <svg
      className={`tc-threads${wrong ? ' is-wrong' : ''}`}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="tc-thread-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      {segs.map(s => (
        <g key={s.key} className="tc-thread" style={{ '--len': s.len.toFixed(1) }}>
          <line className="tc-thread-glow" x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} filter="url(#tc-thread-glow)" />
          <line className="tc-thread-core" x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} />
        </g>
      ))}
      {pts.map(p => (
        <g key={p.id} className="tc-thread-star" style={{ transformOrigin: `${p.x}px ${p.y}px` }}>
          <path className="tc-thread-star-glow" d={starPath(p.x, p.y, 9)} filter="url(#tc-thread-glow)" />
          <path className="tc-thread-star-core" d={starPath(p.x, p.y, 6.5)} />
        </g>
      ))}
    </svg>
  );
}
