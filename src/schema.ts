import type { ArtemisPreset, ModSource } from './types';

/**
 * Preset format written and expected by Artemis firmware 1.2.0.
 *
 * Earlier firmware wrote presets with no `format_schema` key. Firmware 1.2.0
 * silently ignores those, so everything this app sends has to be upgraded
 * first. Schema 2 is a strict superset of the legacy format:
 *
 *   - `format_schema: 2` at the root
 *   - `_v2` twins of every LFO rate and delay time
 *   - `vco_1_tune` in `base` and in every modulation section
 *   - two new effects: `modulations.bbd_resonator`, `delays.bbd_playground`
 *   - four new modulation sources: `lfo_1`, `lfo_2`, `vca_eg`, `eg`
 */
export const FORMAT_SCHEMA = 2;

/** Modulation sources, in the order the machine writes them. */
export const MOD_SOURCES: ModSource[] = [
  'mod_wheel', 'velocity', 'aftertouch', 'cc_74', 'key_track',
  'lfo_1', 'lfo_2', 'vca_eg', 'eg',
];

/** Parameters a modulation source can reach, in the order the machine writes them. */
const MOD_TARGETS = [
  'lfo_1_rate', 'lfo_1_fade', 'lfo_1_vco_amount', 'lfo_1_vcf_amount',
  'lfo_2_rate', 'lfo_2_xmod', 'lfo_2_morph_amount', 'lfo_2_vco_1_pw_amount',
  'vco_sub_noise', 'vco_mix', 'vco_morph', 'vco_1_tune', 'vco_2_tune', 'vco_detune',
  'vco_glide', 'vco_pw', 'vco_fm',
  'lpf_cut', 'lpf_cut_eg_amount', 'lpf_reson', 'lpf_ffm', 'hpf_cut', 'hpf_reson', 'spread',
  'vca_eg_a', 'vca_eg_d', 'vca_eg_s', 'vca_eg_r', 'eg_a', 'eg_d', 'eg_s', 'eg_r',
];
const MOD_FX_TARGETS = ['distortions_generic', 'modulations_generic', 'delays_generic', 'reverbs_generic'];

/** Settings the machine exports for the two effects added in 1.2.0 when they are not in use. */
const BBD_RESONATOR_DEFAULTS = { time: 0.197, offset: 0, feedback: 0.8, spread: 0.5 };
const BBD_PLAYGROUND_DEFAULTS = { time: 0.65, offset: -0.5, feedback: 0.7, spread: 0.5 };

type Json = Record<string, unknown>;

function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Add `key` next to `anchor` unless it is already there. Key order does not
 * matter to a JSON parser, but matching the machine's own order keeps our
 * output comparable with its exports.
 */
function insert(obj: Json, key: string, where: 'before' | 'after', anchor: string, value: unknown): Json {
  if (key in obj) return obj;
  if (!(anchor in obj)) return { ...obj, [key]: value };
  const out: Json = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === anchor && where === 'before') out[key] = value;
    out[k] = v;
    if (k === anchor && where === 'after') out[key] = value;
  }
  return out;
}

/** Give `legacyKey` its `_v2` twin, holding the same value. */
function twin(obj: Json, legacyKey: string): Json {
  return legacyKey in obj ? insert(obj, `${legacyKey}_v2`, 'before', legacyKey, obj[legacyKey]) : obj;
}

function emptyModSection(): Json {
  const section: Json = {};
  for (const k of MOD_TARGETS) section[k] = 0;
  for (const k of MOD_FX_TARGETS) section[k] = { param_1: 0, param_2: 0, param_3: 0, param_4: 0, param_5: 0 };
  return section;
}

function upgradeDelays(delays: Json): Json {
  let d = { ...delays };
  if (isObject(d['stereo'])) d['stereo'] = twin(twin(d['stereo'], 'left_time'), 'right_time');
  if (isObject(d['ping_pong'])) d['ping_pong'] = twin(d['ping_pong'], 'time');
  if (isObject(d['bbd'])) d['bbd'] = twin(d['bbd'], 'time');
  d = insert(d, 'bbd_playground', 'after', 'random_repeater', { ...BBD_PLAYGROUND_DEFAULTS });
  return d;
}

function upgradeBase(base: Json): Json {
  let b = twin(twin(base, 'lfo_1_rate'), 'lfo_2_rate');
  b = insert(b, 'vco_1_tune', 'before', 'vco_2_tune', 0);
  if (isObject(b['modulations'])) {
    b['modulations'] = insert(b['modulations'], 'bbd_resonator', 'after', 'pitch_shifter', { ...BBD_RESONATOR_DEFAULTS });
  }
  if (isObject(b['delays'])) b['delays'] = upgradeDelays(b['delays']);
  return b;
}

/**
 * Return a copy of `preset` in the format firmware 1.2.0 accepts.
 *
 * Values already present are never changed, so this is safe to call on a
 * preset of any vintage and calling it twice changes nothing.
 */
export function upgradePreset(preset: ArtemisPreset): ArtemisPreset {
  const { format_schema: _legacySchema, ...rest } = structuredClone(preset) as Json;
  const p: Json = { format_schema: FORMAT_SCHEMA, ...rest };

  if (isObject(p['base'])) p['base'] = upgradeBase(p['base']);
  for (const src of MOD_SOURCES) {
    p[src] = isObject(p[src])
      ? insert(p[src] as Json, 'vco_1_tune', 'before', 'vco_2_tune', 0)
      : emptyModSection();
  }
  return p as ArtemisPreset;
}
