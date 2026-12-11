import { describe, it, expect } from 'vitest';
import { fxAlgorithmKey } from '../fx';

describe('fxAlgorithmKey', () => {
  it('maps an algorithm name to the block holding its settings', () => {
    expect(fxAlgorithmKey('TapeChorus', { tape_chorus: {} })).toBe('tape_chorus');
    expect(fxAlgorithmKey('PingPong', { ping_pong: {} })).toBe('ping_pong');
  });

  it('knows the names that do not follow the pattern', () => {
    expect(fxAlgorithmKey('BBDDelay', { bbd: {} })).toBe('bbd');
    expect(fxAlgorithmKey('Cloud', { granular: {} })).toBe('granular');
  });

  it('finds the firmware 1.2.0 BBD blocks whatever the machine calls them', () => {
    expect(fxAlgorithmKey('BBDResonator', { bbd_resonator: {} })).toBe('bbd_resonator');
    expect(fxAlgorithmKey('BbdResonator', { bbd_resonator: {} })).toBe('bbd_resonator');
    expect(fxAlgorithmKey('BBDPlayground', { bbd: {}, bbd_playground: {} })).toBe('bbd_playground');
  });

  it('returns null when the block has no settings for the algorithm', () => {
    expect(fxAlgorithmKey('Mystery', { chorus: {} })).toBeNull();
    expect(fxAlgorithmKey('Exponential', { typ: 'Exponential', gain: 0 })).toBeNull();
  });
});
