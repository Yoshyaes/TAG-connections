import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAX_MISTAKES } from '../hooks/usePuzzle';
import { isLoggedIn } from '../lib/api';
import { TIERS, UNKNOWN_EMOJI } from '../lib/tiers';
import { CopyIcon, CheckIcon, ShareIcon } from './Icons';

// Tier N always pairs with the same color name in every puzzle's content
// (class-database.php / puzzle-content.php), a stable content contract.
// Visual pass B4: the squares follow TAG's own ramp (lib/tiers.js), cool
// to hot: 🟦 Straightforward, 🟨 Medium, 🟧 Tricky, 🟪 Devious.
const TIER_EMOJI = Object.fromEntries(Object.entries(TIERS).map(([k, t]) => [k, t.emoji]));

const SHARE_URL = 'https://www.twoaveragegamers.com/connections/';

export default function ShareCard({ puzzle, solvedGroups, mistakes, guessHistory, solved }) {
  const [copyState, setCopyState] = useState('idle'); // idle | copied | shared | error
  // After a failed copy the raw text stays on screen to copy by hand.
  const [showText, setShowText] = useState(false);
  const containerRef = useRef(null);

  // Board resolution scrolls the share block into view — most relevant on
  // short viewports where the modal's content scrolls internally.
  useEffect(() => {
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const puzzleNumber = puzzle?.id || '?';

  // Every group's true item->color mapping is fully known by the time this
  // renders — a win means all 4 groups are in solvedGroups, a loss means
  // usePuzzle's handleFail already merged in the revealed remainder — so
  // resolving each guess attempt's colors here exposes nothing that wasn't
  // already revealed to the player at game-end.
  const itemColorById = {};
  for (const group of solvedGroups) {
    for (const item of group.items || []) {
      itemColorById[item.id] = group.color;
    }
  }

  // One row per guess attempt — correct or wrong — in the order they
  // happened. A wrong guess mixes colors from whichever groups those tiles
  // actually belong to; a correct guess is a solid row. This is what makes
  // the mistakes part of the story instead of erasing them.
  const colorRows = (guessHistory || []).map(attempt => attempt.ids.map(id => itemColorById[id] || null));
  const rows = colorRows.map(r => r.map(c => TIER_EMOJI[c] || UNKNOWN_EMOJI).join(''));

  // "Lives remaining," not groups solved or mistakes made: a perfect game
  // leaves all 4 standing, a loss (all 4 mistakes spent) leaves 0.
  const livesRemaining = Math.max(0, MAX_MISTAKES - mistakes);

  // Dot icons, not a fraction -- matches MistakeTracker's own filled/hollow
  // logic (index < remaining = filled) so the share text and the in-game
  // tracker never disagree on what a given life count looks like.
  const livesDisplay = Array.from({ length: MAX_MISTAKES })
    .map((_, i) => (i < livesRemaining ? '●' : '○'))
    .join(' ');

  let headerSuffix = '';
  if (solved && mistakes === 0) {
    headerSuffix = ' · no mistakes';
  } else if (!solved) {
    // Category-level theme hint, never answer-level — this is the one
    // deliberate exception to "no category names," and only on a loss.
    const hardestGroup = solvedGroups.find(g => g.tier === 4);
    if (hardestGroup) {
      headerSuffix = ` · beaten by a puzzle about ${hardestGroup.name}`;
    }
  }

  const shareText = [
    `TAG Connections #${puzzleNumber}`,
    `🎮 ${livesDisplay}${headerSuffix}`,
    '',
    ...rows,
    '',
    SHARE_URL,
  ].join('\n');

  function trackShare(method) {
    if (typeof window !== 'undefined' && typeof window.tagArcadeTrack === 'function') {
      window.tagArcadeTrack('arcade_share_copied', {
        game: 'connections',
        puzzle_number: puzzleNumber,
        result: solved ? (mistakes === 0 ? 'perfect' : 'solved') : 'lost',
        logged_in: isLoggedIn(),
        method,
      });
    }
  }

  async function handleCopy() {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      setCopyState('error');
      setShowText(true);
      setTimeout(() => setCopyState('idle'), 2000);
      return;
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopyState('copied');
      trackShare('copy');
    } catch {
      setCopyState('error');
      setShowText(true);
    }
    setTimeout(() => setCopyState('idle'), 2000);
  }

  async function handleNativeShare() {
    if (!navigator.share) return;
    try {
      await navigator.share({ text: shareText });
      setCopyState('shared');
      trackShare('native_share');
      setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      // Thrown when the user just closes the native share sheet — not a failure.
    }
  }

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div ref={containerRef} className="flex flex-col items-center gap-4 w-full">
      {/* Visual pass B9: the guesses drawn as real coloured squares (the
          text that gets copied is unchanged in shape, emoji and all). Each
          row is one guess; the squares pop in row by row. */}
      <div className="tc-share" aria-label={`Your guesses, TAG Connections number ${puzzleNumber}`} role="img">
        <div className="tc-share-h" aria-hidden="true">TAG Connections #{puzzleNumber}</div>
        <div className="tc-share-grid" aria-hidden="true">
          {colorRows.map((r, ri) => (
            <div key={ri} className="tc-share-row">
              {r.map((c, ci) => (
                <i
                  key={ci}
                  className={c ? '' : 'is-unknown'}
                  style={{ '--sq': c && TIERS[c] ? TIERS[c].css : undefined, '--d': `${ri * 90 + ci * 35}ms` }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Copy / share buttons */}
      <div className="flex gap-3 w-full">
        <button
          type="button"
          onClick={handleCopy}
          className={`tc-btn-cta tc-btn-wide flex-1 px-6 rounded-tile text-[14px] font-semibold${copyState === 'copied' ? ' is-done' : ''}`}
        >
          {copyState === 'copied' ? <CheckIcon /> : <CopyIcon />}
          {copyState === 'copied' ? 'Copied!' : 'Copy Result'}
        </button>
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className={`tc-btn-steel tc-btn-wide flex-1 px-6 rounded-tile text-[14px] font-semibold${copyState === 'shared' ? ' is-done' : ''}`}
          >
            {copyState === 'shared' ? <CheckIcon /> : <ShareIcon />}
            {copyState === 'shared' ? 'Shared!' : 'Share'}
          </button>
        )}
      </div>
      {showText && (
        <>
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Couldn't copy automatically. Select the text below and copy it.
          </p>
          <textarea
            readOnly
            className="tc-share-text"
            value={shareText}
            rows={rows.length + 5}
            onFocus={(e) => e.target.select()}
          />
        </>
      )}

      {/* C11: the moment a player is most likely to want the archive is
          right after finishing today's puzzle. */}
      <Link to="/archive" className="tc-pill">
        See past puzzles →
      </Link>
    </div>
  );
}
