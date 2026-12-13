import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchArchiveIndex } from '../lib/api';
import { TIERS, TIER_ORDER } from '../lib/tiers';
import { TierBadge } from './Icons';

// Visual pass B11: how you did that day, from the game this device saved
// for that date (the same localStorage record usePuzzle keeps; read only).
// found = the groups the player solved themselves, in the order solved
// (on a loss the saved list also holds the revealed answers, so only the
// first N, N = correct guesses, count as found).
function dayResult(date) {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(`tag_connections_${date}`));
  } catch {
    saved = null;
  }
  if (!saved || !Array.isArray(saved.solvedGroups)) return { played: false, found: [] };
  const correct = (saved.guessHistory || []).filter(g => g && g.correct).length;
  const found = saved.solvedGroups.slice(0, correct).map(g => g.color).filter(c => TIERS[c]);
  const done = saved.gameState === 'COMPLETE' || saved.gameState === 'FAILED';
  return { played: true, done, won: saved.gameState === 'COMPLETE', found };
}

function hardest(found) {
  let best = null;
  for (const c of found) if (!best || TIERS[c].n > TIERS[best].n) best = c;
  return best;
}

function formatDate(isoDate) {
  return new Date(isoDate + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function Archive() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    fetchArchiveIndex()
      .then(data => {
        if (cancelled) return;
        setState({ status: 'ready', ...data });
      })
      .catch(err => {
        if (cancelled) return;
        setState({ status: 'error', message: err.message });
      });
    return () => { cancelled = true; };
  }, []);

  if (state.status === 'loading') {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <div className="text-[15px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
          Loading archive...
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <div className="text-[15px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {`Error: ${state.message}`}
        </div>
      </div>
    );
  }

  const { entries = [], pro_required: proRequired, upgrade_url: upgradeUrl } = state;

  return (
    <div className="tc-archive w-full max-w-game mx-auto px-4 py-6 flex flex-col gap-4">
      <header className="tc-banner w-full">
        <div className="tc-banner-meta">
          <h2 className="tc-banner-num">Puzzle Archive</h2>
          <span className="tc-banner-sub">Every past TAG Connections puzzle. Replay any you missed.</span>
        </div>
        <div className="tc-banner-actions">
          <Link to="/" className="tc-pill">Today&apos;s puzzle</Link>
        </div>
      </header>

      {proRequired && (
        <div
          className="w-full rounded-tile px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          style={{
            background: 'linear-gradient(90deg, rgba(124,77,255,0.18), rgba(34,197,212,0.18))',
            border: '1px solid var(--border)',
          }}
        >
          <div className="flex flex-col">
            <strong style={{ color: 'var(--text-primary)' }}>Pro only</strong>
            <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              Upgrade to TAG Pro to replay any past puzzle.
            </span>
          </div>
          <a
            href={upgradeUrl || '/founding/'}
            className="tc-btn-cta px-4 rounded-tile text-[13px] font-semibold"
          >
            See pricing
          </a>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="text-[14px] text-center py-8" style={{ color: 'var(--text-secondary)' }}>
          No past puzzles yet.
        </div>
      ) : (
        // Inline list reset: the theme's `.tag-content ul` padding pushed
        // the cards 24px right of the banner above them.
        <ul
          className="tc-archive-grid w-full grid grid-cols-2 sm:grid-cols-3 gap-3"
          style={{ listStyle: 'none', margin: 0, padding: 0 }}
        >
          {entries.map(entry => {
            const r = dayResult(entry.date);
            const top = hardest(r.found);
            const label = !r.played
              ? 'Not played'
              : !r.done
                ? 'In progress'
                : r.won
                  ? 'Solved'
                  : `${r.found.length} of 4 found`;
            return (
              <li key={entry.date} style={{ margin: 0, padding: 0 }}>
                <Link
                  to={`/archive/${entry.date}`}
                  title={entry.title || 'Untitled puzzle'}
                  className={`tc-archive-card${r.played ? ' is-played' : ''}`}
                >
                  <span className="tc-archive-title">{entry.title || 'Untitled puzzle'}</span>
                  <span className="tc-archive-foot">
                    <span className="tc-archive-date">{formatDate(entry.date)}</span>
                    {top && <TierBadge color={top} size={22} title={`Hardest group cleared: ${TIERS[top].name}`} />}
                  </span>
                  {/* Four tier colours, lit for each group you found. */}
                  <span className="tc-archive-strip" role="img" aria-label={label}>
                    {TIER_ORDER.map(c => (
                      <i key={c} className={r.found.includes(c) ? 'is-lit' : ''} style={{ '--sq': TIERS[c].css }} />
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
