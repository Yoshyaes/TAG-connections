import { tierOf } from '../lib/tiers';
import { TierPips } from './Icons';

// Visual pass B5: a solved group lands as a lit bar in its tier colour,
// with the tier named ("Tricky ●●●○") so difficulty is never colour alone,
// the group name in the display face, and a faint constellation in the
// corner: every group is a constellation.
//
// `fresh` is true only for the group the player has just solved in this
// visit: that bar gets the landing beat (drop, light sweep, its stars
// lighting one by one). Bars restored from a saved game just fade in,
// staggered by `index`.
//
// `missed` marks a group the player did not find before running out of
// lives: the answer is shown dimmer, with no glow, and labelled "Missed" so
// it never reads as a solve. `landing` is a missed group being revealed in
// this visit: it drops in on its own beat (the hook spaces them out).

// One small star line per tier, in a 150x76 box (right-hand corner).
const CONSTELLATIONS = {
  1: [[22, 56], [58, 34], [96, 46], [128, 20]],
  2: [[18, 30], [52, 54], [90, 24], [126, 48]],
  3: [[24, 48], [50, 20], [88, 40], [120, 16], [134, 52]],
  4: [[16, 54], [46, 26], [78, 50], [104, 18], [136, 36]],
};

export default function GroupReveal({ group, index, fresh = false, missed = false, landing = false }) {
  const tier = tierOf(group.color);
  const n = tier ? tier.n : group.tier || 1;
  const pts = CONSTELLATIONS[n] || CONSTELLATIONS[1];
  const line = pts.map(p => p.join(',')).join(' ');

  return (
    <div
      className={`tc-bar tc-bar-t${n}${fresh ? ' is-fresh' : landing ? ' is-landing' : ' is-restored'}${missed ? ' is-missed' : ''}`}
      style={{
        '--bar': tier ? tier.css : 'var(--accent-primary)',
        animationDelay: fresh || landing ? undefined : `${index * 120}ms`,
      }}
    >
      <svg className="tc-bar-sky" viewBox="0 0 150 76" aria-hidden="true" focusable="false">
        <polyline className="tc-bar-line" points={line} pathLength="1" />
        {pts.map(([x, y], i) => (
          <circle key={i} className="tc-bar-star" cx={x} cy={y} r={i === pts.length - 1 ? 3.6 : 2.7}
            style={{ '--i': i }} />
        ))}
      </svg>
      {(tier || missed) && (
        <span className="tc-bar-tier">
          {missed && <span className="tc-bar-missed">Missed</span>}
          {tier && tier.name}
          {tier && <TierPips n={n} />}
        </span>
      )}
      <span className="tc-bar-name">{group.name}</span>
      <span className="tc-bar-items">{group.items.map(i => i.text).join(', ')}</span>
    </div>
  );
}
