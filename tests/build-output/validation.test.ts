import { describe, expect, it } from 'vitest';
import { FIXTURES, page, parse, sourceOf } from './fixtures.js';

describe.each(FIXTURES)('the broken diagram on $name', (fixture) => {
  const doc = parse(page(fixture, 'broken'));

  if (fixture.validate) {
    it('is left as a code block', () => {
      expect(doc.querySelector('.mermaid-figure')).toBeNull();
      expect(doc.querySelector('pre.mermaid')).toBeNull();
      const block = doc.querySelector('.expressive-code pre[data-language="mermaid"]');
      expect(block).not.toBeNull();
      expect(block!.textContent).toContain('A -->');
    });
  } else {
    it('becomes a figure, as validation is off', () => {
      expect(doc.querySelectorAll('.mermaid-figure')).toHaveLength(1);
      expect(doc.querySelector('pre.mermaid')!.textContent).toBe(sourceOf('broken'));
    });
  }
});
