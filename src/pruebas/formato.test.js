import { expect, it } from 'vitest';
import { nuevoFolio } from '../lib/formato';

it('el folio lleva la fecha y la hora locales', () => {
    expect(nuevoFolio(new Date('2026-12-29T01:30:12Z'))).toBe('INV-20261228-203012');
});
