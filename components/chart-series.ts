/** Categorical chart hues in fixed order (CSS tokens --series-N). */
export const SERIES = Array.from({ length: 8 }, (_, i) => `var(--series-${i + 1})`);
