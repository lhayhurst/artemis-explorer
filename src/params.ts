import type { PresetBase } from './types';

export type ParamKind = 'boolean' | 'enum' | 'number';

/** Switches the machine stores as JSON booleans. */
const BOOLEAN_PARAMS = new Set([
  'vco_sync', 'vco_fm_eg', 'lpf_poles', 'lpf_ffm_noise_source',
]);

/** Parameters the machine stores as a named choice ("Off", "Mid", "Sine"...). */
const ENUM_PARAMS = new Set([
  'play_mode', 'legato', 'glide', 'lpf_track', 'drive_mode',
  'lfo_1_wave', 'lfo_1_vco_target', 'lfo_2_wave', 'lfo_2_sync_mode',
]);

/**
 * Rates that firmware 1.2.0 stores twice: under the legacy key and under a
 * `_v2` twin. The two must agree or the edit is lost on the machine.
 */
const TWINNED_PARAMS = new Set(['lfo_1_rate', 'lfo_2_rate']);

/** How a `base` parameter is stored. A value of the wrong JSON type makes the machine reject the preset. */
export function paramKind(key: string): ParamKind {
  if (BOOLEAN_PARAMS.has(key)) return 'boolean';
  if (ENUM_PARAMS.has(key)) return 'enum';
  return 'number';
}

/** Write a value coming from a form control into `base`, with the JSON type the machine expects. */
export function applyParamEdit(base: PresetBase, key: string, raw: string): void {
  const b = base as Record<string, unknown>;
  const kind = paramKind(key);
  if (kind === 'boolean') { b[key] = raw === 'true'; return; }
  if (kind === 'enum') { b[key] = raw; return; }

  const n = parseFloat(raw);
  if (Number.isNaN(n)) return;
  b[key] = n;
  if (TWINNED_PARAMS.has(key)) b[`${key}_v2`] = n;
}
