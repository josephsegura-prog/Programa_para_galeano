import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const storedValues = new Map<string, string>();
const storage = {
  getItem: vi.fn((key: string) => storedValues.get(key) ?? null),
  setItem: vi.fn((key: string, value: string) => {
    storedValues.set(key, value);
  }),
};

let LS: typeof import('./CaminoContext').LS;

beforeAll(async () => {
  vi.stubGlobal('window', { __SUPABASE_CONFIG__: undefined });
  vi.stubGlobal('localStorage', storage);
  ({ LS } = await import('./CaminoContext'));
});

beforeEach(() => {
  storedValues.clear();
  storage.getItem.mockClear();
  storage.setItem.mockClear();
  storage.setItem.mockImplementation((key, value) => {
    storedValues.set(key, value);
  });
});

afterAll(() => vi.unstubAllGlobals());

describe('local progress storage', () => {
  it.each([
    ['empty object', {}],
    ['empty list', []],
    ['boolean flags', { done: { unit1: true }, checks: [true, false] }],
    ['lesson progress', { done: { unit1: { t: 1, logro: 'solo' } } }],
    ['learner profile', { nino: 'Ana', acompanante: 'Luis' }],
    ['zero count', 0],
    ['false flag', false],
    ['nullable note', null],
  ] as const)('persists and restores %s', (_description, value) => {
    expect(LS.set('progress-test', value)).toBe(true);
    expect(LS.get('progress-test', 'fallback')).toEqual(value);
    expect(storage.setItem).toHaveBeenCalledWith(
      'progress-test',
      JSON.stringify(value)
    );
  });

  it('returns the supplied fallback for an absent key', () => {
    const fallback = { done: {}, checks: {} };

    expect(LS.get('missing-progress', fallback)).toBe(fallback);
  });

  it('parses valid but incomplete cached progress without treating it as corrupt', () => {
    const incompleteProgress = {
      done: { unit1: { t: 1, logro: 'solo' } },
    };
    storedValues.set('partial-progress', JSON.stringify(incompleteProgress));

    expect(LS.get('partial-progress', {})).toEqual(incompleteProgress);
  });

  it('returns the supplied fallback and reports malformed stored JSON', () => {
    storedValues.set('corrupt-progress', '{"done":');
    const fallback = { done: {} };
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(LS.get('corrupt-progress', fallback)).toBe(fallback);
    expect(errorSpy).toHaveBeenCalledWith(
      'Could not read browser data (corrupt-progress):',
      expect.any(SyntaxError)
    );
    errorSpy.mockRestore();
  });

  it('reports a storage write failure instead of claiming persistence succeeded', () => {
    storage.setItem.mockImplementation(() => {
      throw new Error('Storage quota exceeded');
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(LS.set('full-storage', { done: {} })).toBe(false);
    expect(errorSpy).toHaveBeenCalledWith(
      'Could not persist browser data (full-storage):',
      expect.any(Error)
    );
    errorSpy.mockRestore();
  });
});
