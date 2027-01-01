/** Drawn, but kept for later: medals for bonus tasks. To use one, add it to MEDALS in lib/medals.ts
 * and to the count in lib/tracker-summary.ts, then run scripts/medals/generate.mjs. */
export const LATER = [
  { id: 'seva-25', name: 'Seva', how: '25 times' },
  { id: 'sabha-12', name: 'Satsang Sabha', how: '12 times' },
  { id: 'bhajan-100', name: '100 Bhajan', how: '100 times' },
] as const
export type LaterId = (typeof LATER)[number]['id']
