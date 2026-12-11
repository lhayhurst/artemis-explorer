import { describe, it, expect } from 'vitest';
import { paramKind, applyParamEdit } from '../params';
import type { PresetBase } from '../types';

describe('paramKind', () => {
  it('knows the on/off switches the machine stores as booleans', () => {
    for (const k of ['vco_sync', 'vco_fm_eg', 'lpf_poles', 'lpf_ffm_noise_source']) {
      expect(paramKind(k)).toBe('boolean');
    }
  });

  it('knows the parameters the machine stores as named choices', () => {
    for (const k of ['play_mode', 'legato', 'glide', 'lpf_track', 'drive_mode', 'lfo_1_wave', 'lfo_2_sync_mode']) {
      expect(paramKind(k)).toBe('enum');
    }
  });

  it('treats everything else as a number', () => {
    expect(paramKind('lpf_cut')).toBe('number');
    expect(paramKind('vco_1_tune')).toBe('number');
  });
});

describe('applyParamEdit', () => {
  it('stores a number', () => {
    const base: PresetBase = { lpf_cut: 0.1 };
    applyParamEdit(base, 'lpf_cut', '0.75');
    expect(base.lpf_cut).toBe(0.75);
  });

  it('stores a boolean', () => {
    const base: PresetBase = { vco_fm_eg: false };
    applyParamEdit(base, 'vco_fm_eg', 'true');
    expect(base.vco_fm_eg).toBe(true);
  });

  it('stores a named choice as text, never as a boolean or NaN', () => {
    const base: PresetBase = { legato: 'Off', glide: 'On', lpf_track: 'Mid' };
    applyParamEdit(base, 'legato', 'On');
    applyParamEdit(base, 'glide', 'Auto');
    applyParamEdit(base, 'lpf_track', 'High');
    expect(base).toEqual({ legato: 'On', glide: 'Auto', lpf_track: 'High' });
  });

  it('writes an LFO rate to its _v2 twin too, which is the one firmware 1.2.0 reads', () => {
    const base = { lfo_1_rate: 0.1, lfo_1_rate_v2: 0.1, lfo_2_rate: 0.2, lfo_2_rate_v2: 0.2 } as PresetBase;
    applyParamEdit(base, 'lfo_1_rate', '0.6');
    applyParamEdit(base, 'lfo_2_rate', '0.3');
    expect(base).toEqual({ lfo_1_rate: 0.6, lfo_1_rate_v2: 0.6, lfo_2_rate: 0.3, lfo_2_rate_v2: 0.3 });
  });

  it('keeps the twins in step on a legacy preset as well', () => {
    const base: PresetBase = { lfo_1_rate: 0.1 };
    applyParamEdit(base, 'lfo_1_rate', '0.6');
    expect(base.lfo_1_rate_v2).toBe(0.6);
  });

  it('ignores input that is not a number', () => {
    const base: PresetBase = { lpf_cut: 0.1 };
    applyParamEdit(base, 'lpf_cut', '');
    expect(base.lpf_cut).toBe(0.1);
  });
});
