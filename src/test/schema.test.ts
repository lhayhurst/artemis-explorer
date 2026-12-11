import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseSyx } from '../parser';
import { upgradePreset, FORMAT_SCHEMA, MOD_SOURCES } from '../schema';
import type { ArtemisPreset } from '../types';

type Json = Record<string, unknown>;

function loadSyx(rel: string): ArtemisPreset[] {
  const buf = readFileSync(resolve(__dirname, rel));
  return parseSyx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
}

/** A preset exported by an Artemis running firmware 1.2.0 (EXPORT > ACTIVE). */
const MACHINE_PRESET = loadSyx('fixtures/schema2-preset.syx')[0]!;
/** First factory preset of bank A, in the pre-1.2.0 format. */
const LEGACY_PRESET = loadSyx('../../public/artemis-bank-a.bin')[1]!;

const NEW_MOD_SOURCES = ['lfo_1', 'lfo_2', 'vca_eg', 'eg'];

/** Strip everything firmware 1.2.0 added, giving the pre-1.2.0 shape of a preset. */
function downgrade(preset: ArtemisPreset): ArtemisPreset {
  const p = structuredClone(preset) as Json;
  delete p['format_schema'];
  for (const src of NEW_MOD_SOURCES) delete p[src];
  for (const src of ['mod_wheel', 'velocity', 'aftertouch', 'cc_74', 'key_track']) {
    delete (p[src] as Json)['vco_1_tune'];
  }
  const base = p['base'] as Json;
  for (const k of ['lfo_1_rate_v2', 'lfo_2_rate_v2', 'vco_1_tune']) delete base[k];
  delete (base['modulations'] as Json)['bbd_resonator'];
  const delays = base['delays'] as Record<string, Json>;
  delete delays['bbd_playground'];
  delete delays['stereo']!['left_time_v2'];
  delete delays['stereo']!['right_time_v2'];
  delete delays['ping_pong']!['time_v2'];
  delete delays['bbd']!['time_v2'];
  return p as ArtemisPreset;
}

/** Nested key names in order, ignoring leaf values and array contents. */
function keyShape(o: unknown): unknown {
  if (Array.isArray(o) || typeof o !== 'object' || o === null) return null;
  return Object.entries(o).map(([k, v]) => [k, keyShape(v)]);
}

describe('upgradePreset', () => {
  it('rebuilds a machine export from its legacy shape, key order included', () => {
    const legacy = downgrade(MACHINE_PRESET);
    expect(JSON.stringify(upgradePreset(legacy))).toBe(JSON.stringify(MACHINE_PRESET));
  });

  it('gives a factory (legacy) preset the exact structure of a machine export', () => {
    expect(LEGACY_PRESET.format_schema).toBeUndefined();
    expect(keyShape(upgradePreset(LEGACY_PRESET))).toEqual(keyShape(MACHINE_PRESET));
  });

  it('stamps the current format_schema', () => {
    expect(FORMAT_SCHEMA).toBe(2);
    expect(upgradePreset(LEGACY_PRESET).format_schema).toBe(2);
  });

  it('copies each legacy rate and delay time into its _v2 twin', () => {
    const up = upgradePreset(LEGACY_PRESET).base as Json;
    const old = LEGACY_PRESET.base as Json;
    expect(up['lfo_1_rate_v2']).toBe(old['lfo_1_rate']);
    expect(up['lfo_2_rate_v2']).toBe(old['lfo_2_rate']);
    const upDelays = up['delays'] as Record<string, Json>;
    const oldDelays = old['delays'] as Record<string, Json>;
    expect(upDelays['stereo']!['left_time_v2']).toBe(oldDelays['stereo']!['left_time']);
    expect(upDelays['stereo']!['right_time_v2']).toBe(oldDelays['stereo']!['right_time']);
    expect(upDelays['ping_pong']!['time_v2']).toBe(oldDelays['ping_pong']!['time']);
    expect(upDelays['bbd']!['time_v2']).toBe(oldDelays['bbd']!['time']);
  });

  it('keeps every legacy value', () => {
    expect(upgradePreset(LEGACY_PRESET)).toMatchObject(LEGACY_PRESET as Json);
  });

  it('adds the four new modulation sources, all at zero', () => {
    const up = upgradePreset(LEGACY_PRESET) as Json;
    for (const src of NEW_MOD_SOURCES) {
      const section = up[src] as Json;
      expect(Object.keys(section)).toEqual(Object.keys(up['mod_wheel'] as Json));
      expect(section['lpf_cut']).toBe(0);
      expect(section['reverbs_generic']).toEqual({ param_1: 0, param_2: 0, param_3: 0, param_4: 0, param_5: 0 });
    }
    expect(MOD_SOURCES).toEqual(['mod_wheel', 'velocity', 'aftertouch', 'cc_74', 'key_track', ...NEW_MOD_SOURCES]);
  });

  it('leaves a schema-2 preset untouched', () => {
    expect(JSON.stringify(upgradePreset(MACHINE_PRESET))).toBe(JSON.stringify(MACHINE_PRESET));
  });

  it('never overwrites a _v2 value the machine wrote', () => {
    const p = structuredClone(MACHINE_PRESET);
    (p.base as Json)['lfo_1_rate_v2'] = 0.9;
    expect((upgradePreset(p).base as Json)['lfo_1_rate_v2']).toBe(0.9);
  });

  it('does not mutate its input', () => {
    const before = JSON.stringify(LEGACY_PRESET);
    upgradePreset(LEGACY_PRESET);
    expect(JSON.stringify(LEGACY_PRESET)).toBe(before);
  });

  it('upgrades all 512 factory presets to the machine structure', () => {
    const shape = keyShape(MACHINE_PRESET);
    for (const l of 'abcdefgh') {
      const presets = loadSyx(`../../public/artemis-bank-${l}.bin`).slice(1);
      expect(presets).toHaveLength(64);
      for (const p of presets) expect(keyShape(upgradePreset(p))).toEqual(shape);
    }
  });

  it('tolerates a preset with no base', () => {
    expect(upgradePreset({}).format_schema).toBe(2);
  });
});
