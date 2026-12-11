/** Algorithm names (`typ`) whose settings block is not simply the name in snake_case. */
const IRREGULAR_ALGORITHM_KEYS: Record<string, string> = {
  BBDDelay: 'bbd',
  Cloud: 'granular',
};

function snakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

/**
 * Find which sub-object of an FX block holds the settings of its active
 * algorithm, e.g. `TapeChorus` -> `tape_chorus`. Returns null when the block
 * has none (distortions keep their settings at the top level).
 */
export function fxAlgorithmKey(typ: string, block: Record<string, unknown>): string | null {
  const key = IRREGULAR_ALGORITHM_KEYS[typ] ?? snakeCase(typ);
  const settings = block[key];
  return typeof settings === 'object' && settings !== null ? key : null;
}
