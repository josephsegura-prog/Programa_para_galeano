import { describe, expect, it } from 'vitest';
import {
  BRAILLE_ALPHABET,
  BRAILLE_INDICATORS_AND_PUNCT,
  decodeDotsToLabel,
  dotsToUnicode,
  encodeTextToBrailleCells,
  encodeTextToBrailleUnicode,
  unicodeToDots,
} from './braille';

describe('Braille encoding', () => {
  it('encodes capital letters and consecutive numbers with their indicators', () => {
    const cells = encodeTextToBrailleCells('A12');

    expect(cells.map(({ sourceChar }) => sourceChar)).toEqual([
      '↑',
      'A',
      '#',
      '1',
      '2',
    ]);
    expect(cells.map(({ dots }) => dots)).toEqual([
      [6],
      [1],
      [3, 4, 5, 6],
      [1],
      [1, 2],
    ]);
  });

  it('starts a new numeric sequence after a space', () => {
    expect(encodeTextToBrailleCells('12 3').map(({ sourceChar }) => sourceChar))
      .toEqual(['#', '1', '2', ' ', '#', '3']);
  });

  it('converts valid Braille cells to and from dot numbers', () => {
    const cell = dotsToUnicode([1, 3, 8]);

    expect(unicodeToDots(cell)).toEqual([1, 3, 8]);
    expect(unicodeToDots('A')).toEqual([]);
    expect(encodeTextToBrailleUnicode('A')).toBe(`${dotsToUnicode([6])}${dotsToUnicode([1])}`);
  });
});

const unicodePatterns = Array.from({ length: 256 }, (_, mask) => {
  const dots = Array.from({ length: 8 }, (_, bit) => bit + 1)
    .filter((dot) => mask & (1 << (dot - 1)));
  return [mask, dots] as const;
});

describe('Braille Unicode round trips', () => {
  it.each(unicodePatterns)(
    'round-trips Unicode pattern mask %i through its dot positions',
    (mask, expectedDots) => {
      const unicode = String.fromCharCode(0x2800 + mask);

      expect(unicodeToDots(unicode)).toEqual(expectedDots);
      expect(dotsToUnicode(expectedDots)).toBe(unicode);
    }
  );

  it.each(Array.from({ length: 6 }, (_, index) => index + 1))(
    'supports six-dot cell position %i',
    (dot) => {
      expect(unicodeToDots(dotsToUnicode([dot]))).toEqual([dot]);
    }
  );

  it.each([
    [[0], 0],
    [[9], 0],
    [[-1], 0],
    [[1, 9], 1],
    [[1, 1], 1],
    [[1, 2, 3, 4, 5, 6], 63],
  ] as const)(
    'converts valid dot sets while ignoring out-of-range values %j',
    (dots, mask) => {
      expect(dotsToUnicode([...dots])).toBe(
        String.fromCharCode(0x2800 + mask)
      );
    }
  );
});

const spanishLetters = BRAILLE_ALPHABET.flatMap((definition) => [
  [definition.char.toLowerCase(), definition.dots] as const,
  [definition.char, definition.dots] as const,
]);

describe('Spanish alphabet encoding', () => {
  it.each(spanishLetters)(
    'encodes Spanish letter %s using the expected dots',
    (letter, dots) => {
      const cells = encodeTextToBrailleCells(letter);
      const isCapital = letter !== letter.toLowerCase();

      expect(cells.map(({ dots: cellDots }) => cellDots)).toEqual(
        isCapital ? [[6], dots] : [dots]
      );
      expect(cells.at(-1)?.unicode).toBe(dotsToUnicode(dots));
    }
  );

  it.each(BRAILLE_ALPHABET)(
    'labels the dot pattern for %s',
    ({ char, dots, description }) => {
      expect(decodeDotsToLabel([...dots].reverse())).toBe(
        `${char} (${description})`
      );
    }
  );

  it.each(Array.from({ length: 10 }, (_, digit) => String(digit)))(
    'encodes digit %s with a numeric indicator',
    (digit) => {
      const cells = encodeTextToBrailleCells(digit);
      const digitDots = digit === '0'
        ? [2, 4, 5]
        : BRAILLE_ALPHABET[Number(digit) - 1].dots;

      expect(cells.map(({ sourceChar }) => sourceChar)).toEqual(['#', digit]);
      expect(cells.map(({ dots }) => dots)).toEqual([[3, 4, 5, 6], digitDots]);
      expect(encodeTextToBrailleUnicode(digit)).toBe(
        `${dotsToUnicode([3, 4, 5, 6])}${dotsToUnicode(digitDots)}`
      );
    }
  );

  it.each([
    ['.', [2, 5, 6]],
    [',', [2]],
    ['-', [3, 6]],
    [':', [2, 5]],
    [';', [2, 3]],
    ['!', [2, 3, 5]],
    ['?', [2, 3, 6]],
    ['/', [3, 4]],
    ['(', [1, 2, 6]],
    [')', [3, 4, 5]],
    ['+', [2, 3, 5]],
    ['=', [2, 3, 5, 6]],
    ['#', [3, 4, 5, 6]],
  ] as const)(
    'encodes punctuation or indicator %s',
    (character, expectedDots) => {
      const [cell] = encodeTextToBrailleCells(character);
      expect(cell.sourceChar).toBe(character);
      expect(cell.dots).toEqual(expectedDots);
    }
  );

  it.each(BRAILLE_INDICATORS_AND_PUNCT)(
    'recognizes exported Braille sign %s by its dot pattern',
    ({ char, dots, description }) => {
      expect(decodeDotsToLabel(dots)).toBe(`${char} (${description})`);
    }
  );

  it.each([' ', '\t', '🙂', 'ç', 'ø', '€', '中'])(
    'handles whitespace or unsupported character %j without invalid Unicode',
    (character) => {
      const [cell] = encodeTextToBrailleCells(character);
      expect(cell.unicode).toBe(dotsToUnicode([]));
      expect(unicodeToDots(cell.unicode)).toEqual([]);
    }
  );

  it.each([
    ['12 3', ['#', '1', '2', ' ', '#', '3']],
    ['A1B', ['↑', 'A', '#', '1', '↑', 'B']],
    ['ñÑ', ['ñ', '↑', 'Ñ']],
    ['áÉüÜ', ['á', '↑', 'É', 'ü', '↑', 'Ü']],
    ['1-2', ['#', '1', '-', '#', '2']],
    ['1,2', ['#', '1', ',', '#', '2']],
    ['00', ['#', '0', '0']],
    ['A A', ['↑', 'A', ' ', '↑', 'A']],
  ] as const)(
    'tracks capitalization and number mode for %s',
    (text, expectedSources) => {
      expect(encodeTextToBrailleCells(text).map(({ sourceChar }) => sourceChar))
        .toEqual(expectedSources);
    }
  );
});
