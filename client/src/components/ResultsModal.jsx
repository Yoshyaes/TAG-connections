import { useEffect, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import ShareCard from './ShareCard';
import { useStreak } from '../hooks/useStreak';
import { isLoggedIn, fetchLeaderboard } from '../lib/api';
import { tierOf, TIER_HEXES } from '../lib/tiers';
import { FlameIcon, StarIcon, TierPips } from './Icons';
import { MAX_MISTAKES } from '../hooks/usePuzzle';

// The logged-in player's display name (tag-connections.php passes it), to
// find their own row on today's board. Absent for guests: no highlight.
function myName() {
  const n = typeof window !== 'undefined' && window.tagConnections ? window.tagConnections.displayName : '';
  return typeof n === 'string' ? n.trim() : '';
}

function fmtTime(secs) {
  if (secs == null || !Number.isFinite(+secs)) return null;
  const t = Math.max(0, Math.round(+secs));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export default function ResultsModal({ puzzle, solvedGroups, mistakes, guessHistory, solved, onClose }) {
  const { recordPlay, currentStreak } = useStreak();

  useEffect(() => {
    recordPlay(solved);
  }, [solved, recordPlay]);

  // Today's board. Delayed slightly so the player's own /puzzle/complete
  // write (fired as the game ends) has landed before we read the ranking.
  const [board, setBoard] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      fetchLeaderboard(puzzle?.puzzle_date)
        .then((res) => { if (!cancelled) setBoard(res); })
        .catch(() => {});
    }, 900);
    return () => { cancelled = true; clearTimeout(t); };
  }, [puzzle?.puzzle_date]);

  // Confetti on win (skip if user prefers reduced motion)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (solved && !prefersReducedMotion) {
      import('canvas-confetti').then(({ default: confetti }) => {
        confetti({
          particleCount: 80, // tasteful: one modest burst in the tier colours
          spread: 70,
          origin: { y: 0.6 },
          colors: TIER_HEXES,
          scalar: 0.9,
        });

        if (mistakes === 0) {
          setTimeout(() => {
            confetti({
              particleCount: 110, // a second burst only for a perfect game
              spread: 100,
              origin: { y: 0.5 },
              colors: TIER_HEXES,
              scalar: 0.9,
            });
          }, 500);
        }
      }).catch(() => {});
    }
  }, [solved, mistakes]);

  const me = myName();
  const lives = Math.max(0, MAX_MISTAKES - mistakes);
  // Groups the player found come first in solvedGroups; the rest were
  // revealed after the loss.
  const foundCount = (guessHistory || []).filter(g => g.correct).length;
  const mine = me && board && board.entries ? board.entries.find(e => e.display_name === me) : null;
  const myTime = solved && mine ? fmtTime(mine.solve_time_secs) : null;
  const heading = solved ? (mistakes === 0 ? 'Perfect!' : 'Nice Work!') : 'So Close';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="tc-results-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={solved ? 'Puzzle complete' : 'Game over'}
        >
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className={`tc-results w-full max-w-sm flex flex-col items-center max-h-[90vh] overflow-y-auto${solved ? ' is-win' : ' is-loss'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* A3: a trophy of four pieces for a win; three locked and the
                fourth just out of reach for a loss. A CSS background, so the
                picture only loads when this card opens. */}
            <div className="tc-results-art" aria-hidden="true" />

            <div className="tc-results-head text-center">
              <h2 className="tc-results-title">{heading}</h2>
              <p className="tc-results-sub">
                {solved
                  ? `Solved with ${mistakes} mistake${mistakes !== 1 ? 's' : ''}`
                  : 'Out of lives. Here is how it fit together.'}
              </p>
              <div className="tc-chips">
                <span className="tc-chip">
                  <span className="tc-chip-stars" aria-hidden="true">
                    {Array.from({ length: MAX_MISTAKES }).map((_, i) => (
                      <StarIcon key={i} size={13} className={i < lives ? 'is-on' : ''} />
                    ))}
                  </span>
                  {lives} {lives === 1 ? 'life' : 'lives'} left
                </span>
                {myTime && <span className="tc-chip">{myTime}</span>}
                {currentStreak > 0 && (
                  <span className="tc-chip">
                    <FlameIcon size={13} />
                    {currentStreak} day streak
                  </span>
                )}
              </div>
            </div>

            {/* On a loss the board sits behind the scrim, so the answers
                come into the card: what the player missed, right away. */}
            {!solved && solvedGroups.length > 0 && (
              <div className="tc-answers w-full">
                {solvedGroups.map((g, i) => {
                  const t = tierOf(g.color);
                  return (
                    <div
                      key={g.id}
                      className={`tc-answer${i >= foundCount ? ' is-missed' : ''}`}
                      style={{ '--bar': t ? t.css : 'var(--accent-primary)', '--d': `${i * 80}ms` }}
                    >
                      <span className="tc-answer-name">
                        {i >= foundCount && <span className="tc-answer-missed">Missed</span>}
                        {g.name}
                        {t && <TierPips n={t.n} />}
                      </span>
                      <span className="tc-answer-items">{(g.items || []).map(it => it.text).join(', ')}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Share card: the first thing a player can act on. */}
            <ShareCard
              puzzle={puzzle}
              solvedGroups={solvedGroups}
              mistakes={mistakes}
              guessHistory={guessHistory}
              solved={solved}
            />

            {/* Daily leaderboard: solved runs, fewest mistakes then fastest */}
            {board && board.entries && board.entries.length > 0 && (
              <div className="tc-board-list w-full">
                <p className="tc-board-list-h">Today&apos;s board</p>
                <ol>
                  {board.entries.slice(0, 5).map((e) => (
                    <li key={e.rank} className={me && e.display_name === me ? 'is-you' : ''}>
                      <span className="tc-rank">{e.rank}</span>
                      <span className="flex-1 truncate">{e.display_name}</span>
                      <span className="tc-rank-meta">
                        {e.mistakes} miss{e.mistakes === 1 ? '' : 'es'}
                        {e.solve_time_secs != null ? ` · ${e.solve_time_secs}s` : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Login prompt for anonymous users */}
            {!isLoggedIn() && (
              <a
                href={(() => {
                  const apiUrl = window.tagConnections?.apiUrl || '';
                  const siteRoot = apiUrl.split('/wp-json')[0];
                  return `${siteRoot}/wp-login.php?redirect_to=${encodeURIComponent(window.location.href)}`;
                })()}
                className="tc-login w-full flex items-center gap-3 px-4 py-3 rounded-tile text-[13px] no-underline"
              >
                <span className="font-semibold" style={{ color: 'var(--accent-secondary)' }}>
                  Log in to save your streak across devices
                </span>
                <span className="ml-auto" style={{ color: 'var(--text-secondary)' }}>
                  &rarr;
                </span>
              </a>
            )}

            <button type="button" onClick={onClose} className="tc-results-close">
              Close
            </button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}
