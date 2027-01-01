import { describe, expect, it } from 'vitest';
import { layoutPage, type PlacedText } from '../../src/pdf-layout.ts';

/** Letters are 5 wide and 10 high. */
const t = (x: number, y: number, str: string, over: Partial<PlacedText> = {}): PlacedText =>
  ({ str, x, y, width: str.length * 5, size: 10, turned: false, eol: false, ...over });

describe('layoutPage', () => {
  it('joins pieces of one line, with spaces only where there is a gap', () => {
    expect(layoutPage([t(0, 10, '2345'), t(23, 10, '6789'), t(43, 10, '0124'), t(0, 24, 'next')])).toBe('2345 67890124\nnext');
  });
  it('keeps table columns apart with a tab, and paragraphs with an empty line', () => {
    expect(layoutPage([t(0, 10, '1 March'), t(100, 10, '500.00'), t(0, 24, '2 March'), t(100, 24, '20.00'), t(0, 60, 'Total')]))
      .toBe('1 March\t500.00\n2 March\t20.00\n\nTotal');
  });
  it('puts values next to labels that were drawn first', () => {
    expect(layoutPage([t(0, 10, 'Name'), t(0, 24, 'PAN'), t(0, 38, 'City'), t(90, 10, 'Asha'), t(90, 24, 'X'), t(90, 38, 'Pune'), t(200, 10, 'a'), t(200, 24, 'b')]))
      .toBe('Name\tAsha\ta\nPAN\tX\tb\nCity\tPune');
  });
  it('reads columns of sentences one after the other', () => {
    const column = (x: number, who: string) => [0, 1, 2].map((i) => t(x, 10 + i * 14, `${who} ordinary sentence line ${i}`));
    const out = layoutPage([...column(0, 'left'), ...column(300, 'right')]);
    expect(out.split('\n').map((l) => l.split(' ')[0])).toEqual(['left', 'left', 'left', 'right', 'right', 'right']);
  });
  it('keeps sideways notes out of the lines', () => {
    expect(layoutPage([t(0, 10, 'Body'), t(500, 10, 'margin note', { turned: true, eol: true }), t(0, 24, 'more')])).toBe('Body\nmargin note\nmore');
  });
  it('gives nothing for a page without text', () => expect(layoutPage([t(0, 0, ' ')])).toBe(''));
});
