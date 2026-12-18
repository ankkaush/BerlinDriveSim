import { describe, expect, it } from 'vitest';
import de from './locales/de.json';
import en from './locales/en.json';

function entries(node: object, prefix = ''): [string, string][] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[prefix + key, value] as [string, string]]
      : entries(value as object, `${prefix}${key}.`),
  );
}

describe('translations', () => {
  it('has the same keys in English and German', () => {
    const keys = (o: object) => entries(o).map(([k]) => k).sort();
    expect(keys(de)).toEqual(keys(en));
  });

  it('has no empty strings', () => {
    for (const [, value] of [...entries(en), ...entries(de)]) expect(value.trim()).not.toBe('');
  });
});
