import { useRef } from 'react';
import { StarIcon } from './Icons';

// Visual pass B7: lives, not dots. Four gold stars; a wrong guess dims one
// and lets it drop (once, as it happens: a reloaded game shows the spent
// stars already settled). On the last life the remaining star breathes, so
// the tension of the final guess reads without a word.
export default function MistakeTracker({ mistakes, maxMistakes = 4 }) {
  const remaining = Math.max(0, maxMistakes - mistakes);
  // Stars lost since the first render, so only a loss that happens in front
  // of the player animates.
  const firstRef = useRef(null);
  if (firstRef.current === null) firstRef.current = remaining;
  const settled = firstRef.current;

  return (
    <div className="tc-lives">
      <span className="tc-lives-label" aria-hidden="true">Lives</span>
      <span className="sr-only">{`${remaining} of ${maxMistakes} lives left`}</span>
      <span className="tc-lives-stars" aria-hidden="true">
        {Array.from({ length: maxMistakes }).map((_, i) => {
          const live = i < remaining;
          const cls = live
            ? `tc-life is-live${remaining === 1 ? ' is-last' : ''}`
            : `tc-life is-lost${i < settled ? ' is-dropping' : ''}`;
          return (
            <span key={i} className={cls}>
              <StarIcon size={20} />
            </span>
          );
        })}
      </span>
    </div>
  );
}
