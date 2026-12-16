import { describe, expect, it } from 'vitest';
import { caretAfterFormat, formatPhone, isValidPhone, phoneDigits } from '../../src/core/phone';

describe('phoneDigits', () => {
  it('maps +82 mobile numbers to the domestic 010 form', () => {
    expect(phoneDigits('+82 10-1234-5678')).toBe('01012345678');
  });
  it('strips spaces and hyphens', () => {
    expect(phoneDigits('010 1234 5678')).toBe('01012345678');
  });
  it('keeps other country codes with a plus', () => {
    expect(phoneDigits('+1 (555) 123-4567')).toBe('+15551234567');
  });
});

describe('formatPhone', () => {
  it.each([
    ['010123', '010-123'],
    ['0101234567', '010-123-4567'],
    ['01012345678', '010-1234-5678'],
    ['+82 10 1234 5678', '010-1234-5678'],
    ['+1 555 123 4567', '+1 555 123 4567'],
    ['+1 555 abc 4567', '+1 555  4567'],
    ['010', '010'],
    ['', ''],
  ])('%s → %s', (raw, expected) => {
    expect(formatPhone(raw)).toBe(expected);
  });
});

describe('isValidPhone', () => {
  it('rejects a short domestic number', () => expect(isValidPhone('010-1234-567')).toBe(false));
  it('accepts +82 autofill', () => expect(isValidPhone('+82 10 1234 5678')).toBe(true));
  it('accepts international', () => expect(isValidPhone('+1 555 123 4567')).toBe(true));
  it('rejects landline-like input', () => expect(isValidPhone('02-123-4567')).toBe(false));
});

describe('caretAfterFormat', () => {
  it('moves past an inserted hyphen', () => {
    expect(caretAfterFormat('010123', 6, '010-123')).toBe(7);
  });
  it('stays after the same digit count when a digit is deleted', () => {
    expect(caretAfterFormat('010-1234-5678', 4, '010-234-5678')).toBe(4);
  });
});
