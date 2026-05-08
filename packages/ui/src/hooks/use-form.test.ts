import { describe, it, expect, vi } from 'vitest';
import { requiredRule, minLengthRule, maxLengthRule, emailRule, patternRule } from './use-form';

describe('validation rules', () => {
  describe('requiredRule', () => {
    const rule = requiredRule('Required');

    it('should reject empty string', () => {
      expect(rule.validate('')).toBe('Required');
    });

    it('should reject null', () => {
      expect(rule.validate(null)).toBe('Required');
    });

    it('should reject undefined', () => {
      expect(rule.validate(undefined)).toBe('Required');
    });

    it('should reject empty array', () => {
      expect(rule.validate([])).toBe('Required');
    });

    it('should accept non-empty values', () => {
      expect(rule.validate('value')).toBeNull();
      expect(rule.validate(0)).toBeNull();
      expect(rule.validate([1])).toBeNull();
    });
  });

  describe('minLengthRule', () => {
    const rule = minLengthRule(3, 'Min 3 chars');

    it('should reject short strings', () => {
      expect(rule.validate('ab')).toBe('Min 3 chars');
    });

    it('should accept strings meeting minimum', () => {
      expect(rule.validate('abc')).toBeNull();
      expect(rule.validate('abcd')).toBeNull();
    });
  });

  describe('maxLengthRule', () => {
    const rule = maxLengthRule(5, 'Max 5 chars');

    it('should reject long strings', () => {
      expect(rule.validate('abcdef')).toBe('Max 5 chars');
    });

    it('should accept strings within limit', () => {
      expect(rule.validate('abc')).toBeNull();
      expect(rule.validate('abcde')).toBeNull();
    });
  });

  describe('emailRule', () => {
    const rule = emailRule('Invalid email');

    it('should reject invalid emails', () => {
      expect(rule.validate('not-an-email')).toBe('Invalid email');
      expect(rule.validate('@domain')).toBe('Invalid email');
      expect(rule.validate('user@')).toBe('Invalid email');
    });

    it('should accept valid emails', () => {
      expect(rule.validate('user@domain.com')).toBeNull();
      expect(rule.validate('test.name@example.org')).toBeNull();
    });
  });

  describe('patternRule', () => {
    const rule = patternRule(/^[A-Z]+$/, 'Uppercase only');

    it('should reject non-matching values', () => {
      expect(rule.validate('abc')).toBe('Uppercase only');
      expect(rule.validate('AbC')).toBe('Uppercase only');
    });

    it('should accept matching values', () => {
      expect(rule.validate('ABC')).toBeNull();
      expect(rule.validate('XYZ')).toBeNull();
    });
  });
});
