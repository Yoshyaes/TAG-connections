import { useLayoutEffect } from 'react';

// B2 (visual pass 2026-12): one text size for the whole board, the largest
// at which every word on it fits whole. Words only ever break at spaces;
// a word that cannot fit even at the floor is the one case allowed to wrap
// (with a hyphen, via .tc-fit-floor).
//
// The size is fixed per puzzle and board width, not per tile count, so it
// does not jump when a group is solved and its tiles leave the grid.
const BASE_PX = { phone: 15, wide: 17 };
const FLOOR_PX = 11;
const STEP_PX = 0.5;

export function fitBoard(grid) {
  if (!grid) return null;
  const tiles = Array.from(grid.querySelectorAll('.tag-tile'));
  if (!grid.clientWidth || tiles.length === 0) return null;
  // Room inside each tile, and every whole word in it.
  const runs = tiles.map(t => {
    const cs = window.getComputedStyle(t);
    const room = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return { room, words: Array.from(t.querySelectorAll('.tc-word')) };
  });
  const fits = () => runs.every(r => r.words.every(w => w.getBoundingClientRect().width <= r.room + 0.5));
  let fs = grid.clientWidth < 440 ? BASE_PX.phone : BASE_PX.wide;
  // No transitions while measuring: each step must read its real size.
  grid.classList.add('tc-fitting');
  grid.classList.remove('tc-fit-floor');
  grid.style.setProperty('--tc-fs', `${fs}px`);
  while (fs > FLOOR_PX && !fits()) {
    fs -= STEP_PX;
    grid.style.setProperty('--tc-fs', `${fs}px`);
  }
  grid.classList.toggle('tc-fit-floor', !fits());
  grid.classList.remove('tc-fitting');
  return fs;
}

export function useBoardFit(gridRef, puzzleKey, hasGrid) {
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || !hasGrid) return undefined;
    let lastWidth = -1;
    let raf = 0;
    const run = () => {
      const w = grid.clientWidth;
      if (w === lastWidth) return;
      lastWidth = w;
      fitBoard(grid);
    };
    run();
    // Web fonts change word widths: measure again once they are in.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { lastWidth = -1; run(); }).catch(() => {});
    }
    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(() => {
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(run);
      });
      ro.observe(grid);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
    };
  }, [gridRef, puzzleKey, hasGrid]);
}
