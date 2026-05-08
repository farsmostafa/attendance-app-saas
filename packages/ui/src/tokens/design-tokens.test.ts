import { describe, it, expect } from 'vitest';
import {
  colors,
  spacing,
  borderRadius,
  borderWidth,
  fontSize,
  fontWeight,
  shadow,
  touchTarget,
  typography,
} from '../design-tokens';

describe('design-tokens', () => {
  it('should define all required color tokens', () => {
    expect(colors.canvas).toBeDefined();
    expect(colors.surface).toBeDefined();
    expect(colors.ink).toBeDefined();
    expect(colors.teal).toBeDefined();
    expect(colors.blue).toBeDefined();
    expect(colors.amber).toBeDefined();
    expect(colors.red).toBeDefined();
    expect(colors.border).toBeDefined();
  });

  it('should have consistent spacing scale', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(12);
    expect(spacing.lg).toBe(16);
    expect(spacing.xl).toBe(24);
  });

  it('should define border radius values', () => {
    expect(borderRadius.none).toBe(0);
    expect(borderRadius.sm).toBe(4);
    expect(borderRadius.md).toBe(8);
  });

  it('should define border width values', () => {
    expect(borderWidth.none).toBe(0);
    expect(borderWidth.sm).toBe(1);
    expect(borderWidth.md).toBe(2);
  });

  it('should define font size scale', () => {
    expect(fontSize.xs).toBe(12);
    expect(fontSize.sm).toBe(14);
    expect(fontSize.md).toBe(16);
    expect(fontSize.lg).toBe(18);
  });

  it('should define font weight values', () => {
    expect(fontWeight.normal).toBe('400');
    expect(fontWeight.medium).toBe('500');
    expect(fontWeight.semibold).toBe('600');
    expect(fontWeight.bold).toBe('700');
  });

  it('should define shadow presets including brutal style', () => {
    expect(shadow.none).toBe('none');
    expect(shadow.brutal).toBe('4px 4px 0 0 #1A1A1A');
    expect(shadow.brutalSm).toBe('2px 2px 0 0 #1A1A1A');
  });

  it('should define accessible touch targets', () => {
    expect(touchTarget.minimum).toBe(44);
    expect(touchTarget.comfortable).toBe(48);
  });

  it('should define typography presets', () => {
    expect(typography.heading.lg.fontSize).toBe(fontSize['3xl']);
    expect(typography.heading.lg.fontWeight).toBe(fontWeight.bold);
    expect(typography.body.md.fontSize).toBe(fontSize.md);
    expect(typography.label.sm.fontSize).toBe(fontSize.sm);
  });
});
