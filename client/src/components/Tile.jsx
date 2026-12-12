import { useState, useEffect, Fragment } from 'react';

export default function Tile({ item, isSelected, isWrong, isSolving = false, solveColor = null, onToggle, disabled }) {
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (isWrong) {
      setShaking(true);
      const timer = setTimeout(() => setShaking(false), 400);
      return () => clearTimeout(timer);
    }
  }, [isWrong]);

  // Text size is set for the whole board at once (useBoardFit), so a long
  // word no longer gets its own smaller size or breaks mid-word.
  const text = item.text;

  return (
    <button
      type="button"
      data-tile-id={String(item.id)}
      onClick={() => !disabled && onToggle(item.id)}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onToggle(item.id);
        }
      }}
      disabled={disabled}
      aria-pressed={isSelected}
      aria-label={`${text}${isSelected ? ', selected' : ''}`}
      className={`
        tag-tile
        ${isSelected ? 'tag-tile-selected' : ''}
        ${shaking ? 'animate-shake' : ''}
        ${isSolving ? 'tag-tile-solving' : ''}
        ${disabled && !isSolving ? 'tag-tile-disabled' : ''}
      `}
      style={isSolving && solveColor ? { '--solve-color': solveColor } : undefined}
    >
      {shaking && (
        <div className="absolute inset-0 rounded-tile animate-red-flash pointer-events-none" />
      )}
      <span className="tag-tile-text">
        {/* Each word is an unbreakable run, so a line can only break at a
            space (never inside "Permadeath", nor at the hyphen in "Run-Based"). */}
        {text.split(' ').map((w, i) => (
          <Fragment key={i}>{i > 0 ? ' ' : null}<span className="tc-word">{w}</span></Fragment>
        ))}
      </span>
    </button>
  );
}
