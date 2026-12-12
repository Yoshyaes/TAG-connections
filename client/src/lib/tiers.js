// Visual pass 2026-12 (B4): TAG's own tier colours, cool to hot.
//
// Puzzles and saved games store a colour NAME per group (green, blue,
// purple, gold): that is a stable content contract and does not change.
// What changes is only what each name paints, here and in index.css's
// --tier-* tokens, and which square the share text uses. Tier N always
// pairs with the same name (class-database.php / puzzle-content.php).
export const TIERS = {
  green: { n: 1, name: 'Straightforward', hex: '#22C5D4', css: 'var(--tier-green)', emoji: '🟦' },
  blue: { n: 2, name: 'Medium', hex: '#FFC93C', css: 'var(--tier-blue)', emoji: '🟨' },
  purple: { n: 3, name: 'Tricky', hex: '#FF8A3D', css: 'var(--tier-purple)', emoji: '🟧' },
  gold: { n: 4, name: 'Devious', hex: '#FF4FB8', css: 'var(--tier-gold)', emoji: '🟪' },
};

export const TIER_ORDER = ['green', 'blue', 'purple', 'gold'];

export function tierOf(color) {
  return TIERS[color] || null;
}

// For the share-text and the drawn grid: a guess's tile with no known group.
export const UNKNOWN_EMOJI = '⬜';

// Confetti and other effects that want plain hex values.
export const TIER_HEXES = TIER_ORDER.map(c => TIERS[c].hex);
