import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWarnings, warnAboutCompressHtml, warnOnce } from './warnings.js';

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  resetWarnings();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
});

describe('warnOnce', () => {
  it('warns once per key, with the kit prefix', () => {
    warnOnce('a', 'first');
    warnOnce('a', 'first again');
    warnOnce('b', 'second');
    expect(warn.mock.calls).toEqual([
      ['[astro-mermaid-kit] first'],
      ['[astro-mermaid-kit] second'],
    ]);
  });

  it('warns again after resetWarnings', () => {
    warnOnce('a', 'first');
    resetWarnings();
    warnOnce('a', 'first');
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe('warnAboutCompressHtml', () => {
  it("warns once, naming compressHTML: true, while compressHTML is 'jsx'", () => {
    warnAboutCompressHtml('jsx');
    warnAboutCompressHtml('jsx');
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toMatch(/^\[astro-mermaid-kit\] compressHTML: 'jsx'/);
    expect(message).toContain('compressHTML: true');
  });

  it.each([true, false, undefined])('does not warn with compressHTML: %s', (value) => {
    warnAboutCompressHtml(value);
    expect(warn).not.toHaveBeenCalled();
  });
});
