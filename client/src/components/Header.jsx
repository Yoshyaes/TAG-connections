import { Link } from 'react-router-dom';
import { useStreak } from '../hooks/useStreak';
import { FlameIcon } from './Icons';

// Visual pass B8 + A2: the board's banner. Number, date, streak and the
// day's puzzle title sit on one compact block over the constellation art,
// with the Archive pill at the right, instead of a meta line, a lone centred
// Archive link and a 24px gap (about 40px saved above the board).
//
// The page H1 ("Connections") stays the theme's, in its title row; this is
// not a second heading. `onOpenRules` keeps the game's own "How to play"
// button for standalone use; the arcade shell hides it and shows its own.
export default function Header({ puzzleNumber, puzzleDate, puzzleTitle, isArchive = false, onOpenRules }) {
  const { currentStreak } = useStreak();

  const formattedDate = puzzleDate
    ? new Date(puzzleDate + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <header className="tc-banner w-full">
      <div className="tc-banner-meta">
        {puzzleNumber && <span className="tc-banner-num">Puzzle #{puzzleNumber}</span>}
        <span className="tc-banner-sub">
          {formattedDate && <span>{formattedDate}</span>}
          {currentStreak > 0 && !isArchive && (
            <span className="tc-streak">
              <FlameIcon size={13} />
              {currentStreak} day streak
            </span>
          )}
        </span>
        {/* Decision 2: the day's puzzle title, small, under the number. It
            hints at the theme, never at a group. */}
        {puzzleTitle && (
          <span className="tc-banner-title">{isArchive ? puzzleTitle : `Today: ${puzzleTitle}`}</span>
        )}
      </div>
      <div className="tc-banner-actions">
        {onOpenRules && (
          <button
            type="button"
            onClick={onOpenRules}
            className="tag-connections-rules-open tc-pill"
            aria-haspopup="dialog"
          >
            How to play
          </button>
        )}
        <Link to="/archive" className="tc-pill">
          Archive
        </Link>
      </div>
    </header>
  );
}
