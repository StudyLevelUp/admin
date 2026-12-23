import { describe, expect, it } from 'vitest';
import { choiceParam, pageParam } from './list-params';

describe('pageParam', () => {
  it('reads a positive whole page number', () => {
    expect(pageParam('3')).toBe(3);
    expect(pageParam(['2', '5'])).toBe(2);
  });

  it('falls back to 1 for anything else', () => {
    for (const value of [undefined, '', '0', '-1', '1.5', 'abc', '10001']) {
      expect(pageParam(value)).toBe(1);
    }
  });
});

describe('choiceParam', () => {
  const allowed = ['OPEN', 'ALL'] as const;

  it('keeps an allowed value', () => {
    expect(choiceParam('ALL', allowed, 'OPEN')).toBe('ALL');
  });

  it('falls back for unknown or missing values', () => {
    expect(choiceParam('open', allowed, 'OPEN')).toBe('OPEN');
    expect(choiceParam(undefined, allowed, 'OPEN')).toBe('OPEN');
  });
});
