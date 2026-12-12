// Small inline SVG icons (visual pass B12): they replace 🔥, 🎮 and the
// coloured-circle emoji on screen, which render differently on every phone.
// The share TEXT keeps its emoji, since it has to paste anywhere.
import { TIERS } from '../lib/tiers';

const STAR_PATH = 'M12 2.2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.3 1.3-6.6L2.5 9.1l6.6-.8z';

export function StarIcon({ size = 20, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={STAR_PATH} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function FlameIcon({ size = 14, className = '' }) {
  return (
    <svg className={className} width={size * 0.86} height={size} viewBox="0 0 12 14" aria-hidden="true" focusable="false">
      <path d="M6 0c1 3 5 4.5 5 8.5A5 5 0 0 1 1 8.5C1 6 2.6 5 3 3.2 4 4.5 4.3 5.6 4.3 6.6 5.6 5 6.4 2.8 6 0z" fill="#FF8A3D" />
      <path d="M6 6.4c.5 1.4 2.6 2.2 2.6 4.1a2.6 2.6 0 0 1-5.2 0c0-1 .7-1.6 1-2.4.4.6.6 1.1.6 1.6.7-.8 1.2-1.9 1-3.3z" fill="#FFC93C" />
    </svg>
  );
}

const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function ShuffleIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...LINE}>
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </svg>
  );
}

export function ClearIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...LINE} strokeWidth={2.6}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ShareIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...LINE} strokeWidth={2.2}>
      <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

export function CopyIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...LINE} strokeWidth={2.2}>
      <rect x="9" y="9" width="12" height="12" rx="2.5" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </svg>
  );
}

export function CheckIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...LINE} strokeWidth={2.8}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

// A4: tier badge, drawn in code. One to three stars, then a crown, on a coin
// in the tier's colour, so difficulty is never carried by colour alone.
const BADGE_STARS = {
  1: [[16, 16.5, 7]],
  2: [[11.2, 17, 5.4], [20.8, 15, 5.4]],
  3: [[9.4, 18.4, 4.6], [16, 12.6, 4.6], [22.6, 18.4, 4.6]],
};
function starAt(cx, cy, r) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function TierBadge({ color, size = 28, title }) {
  const tier = TIERS[color];
  if (!tier) return null;
  const fill = tier.hex;
  return (
    <svg className="tc-badge" width={size} height={size} viewBox="0 0 32 32" role={title ? 'img' : undefined}
      aria-label={title || undefined} aria-hidden={title ? undefined : 'true'} focusable="false">
      <circle cx="16" cy="16" r="15" fill={fill} />
      <circle cx="16" cy="16" r="15" fill="url(#tc-badge-shade)" />
      <circle cx="16" cy="16" r="11.6" fill="none" stroke="rgba(11,15,26,.28)" strokeWidth="1.4" />
      <defs>
        <radialGradient id="tc-badge-shade" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </radialGradient>
      </defs>
      {tier.n < 4
        ? BADGE_STARS[tier.n].map(([x, y, r], i) => (
          <polygon key={i} points={starAt(x, y, r)} fill="#0B0F1A" fillOpacity=".82" />
        ))
        : <path d="M8.5 21.5h15l1.2-9.3-4.6 3.6L16 9.6l-4.1 6.2-4.6-3.6z M8.6 23.2h14.8v1.9H8.6z" fill="#0B0F1A" fillOpacity=".82" />}
    </svg>
  );
}

// "●●○○"-style pips for a tier label, as shapes rather than glyphs.
export function TierPips({ n, total = 4 }) {
  return (
    <span className="tc-pips" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={i < n ? 'is-on' : ''} />
      ))}
    </span>
  );
}
