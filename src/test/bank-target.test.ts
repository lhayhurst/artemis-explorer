import { describe, it, expect } from 'vitest';
import { resolveBankTarget } from '../bank-target';
import type { BankLetter } from '../types';

const ALL: BankLetter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

describe('resolveBankTarget', () => {
  it('uses the bank letter named in the filename when present', () => {
    expect(resolveBankTarget('artemis-bank-c.syx', [], null)).toBe('C');
    expect(resolveBankTarget('My Bank D.syx', ['A'], 'B')).toBe('D');
    expect(resolveBankTarget('dump_e.bin', ALL, 'A')).toBe('E');
  });

  it('loads into the selected (active) bank when the filename is generic', () => {
    expect(resolveBankTarget('mypatches.syx', ALL, 'F')).toBe('F');
    expect(resolveBankTarget('export.syx', ['A', 'B'], 'B')).toBe('B');
  });

  it('falls back to the first empty bank when nothing is selected', () => {
    expect(resolveBankTarget('export.syx', ['A', 'B'], null)).toBe('C');
  });

  it('defaults to A when generic, no selection, and all banks full', () => {
    expect(resolveBankTarget('export.syx', ALL, null)).toBe('A');
  });

  it('prefers the filename bank even over the active bank', () => {
    expect(resolveBankTarget('bank-h.syx', ALL, 'A')).toBe('H');
  });
});
