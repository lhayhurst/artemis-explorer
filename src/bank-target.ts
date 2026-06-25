import type { BankLetter } from './types';

const BANK_LETTERS: BankLetter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/** Extract an explicit bank letter from a filename, e.g. "bank-c.syx" -> "C". */
export function bankFromFileName(fileName: string): BankLetter | null {
  const m =
    fileName.match(/bank[_\-\s]*([a-hA-H])/i) ??
    fileName.match(/[_\-\s]([a-hA-H])\.(syx|bin)$/i);
  return m?.[1] ? (m[1].toUpperCase() as BankLetter) : null;
}

/**
 * Decide which bank an imported file should load into.
 * Precedence: explicit bank letter in the filename > the currently selected
 * (active) bank > the first empty bank > bank A.
 */
export function resolveBankTarget(
  fileName: string,
  loadedBanks: BankLetter[],
  activeBank: BankLetter | null,
): BankLetter {
  const named = bankFromFileName(fileName);
  if (named) return named;
  if (activeBank) return activeBank;
  const empty = BANK_LETTERS.find((l) => !loadedBanks.includes(l));
  return empty ?? 'A';
}
