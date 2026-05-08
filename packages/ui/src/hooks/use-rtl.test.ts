import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('getLogicalSpacing', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('should return marginInlineStart for web start spacing', async () => {
    vi.doMock('react-native', () => ({
      I18nManager: { isRTL: false },
      Platform: { OS: 'web' },
    }));

    const { getLogicalSpacing } = await import('./use-rtl');
    const result = getLogicalSpacing('start', 16);
    expect(result).toEqual({ marginInlineStart: 16 });

    vi.doUnmock('react-native');
  });

  it('should return marginInlineEnd for web end spacing', async () => {
    vi.doMock('react-native', () => ({
      I18nManager: { isRTL: false },
      Platform: { OS: 'web' },
    }));

    const { getLogicalSpacing } = await import('./use-rtl');
    const result = getLogicalSpacing('end', 16);
    expect(result).toEqual({ marginInlineEnd: 16 });

    vi.doUnmock('react-native');
  });
});

describe('getLogicalPadding', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('should return paddingInlineStart for web start padding', async () => {
    vi.doMock('react-native', () => ({
      I18nManager: { isRTL: false },
      Platform: { OS: 'web' },
    }));

    const { getLogicalPadding } = await import('./use-rtl');
    const result = getLogicalPadding('start', 12);
    expect(result).toEqual({ paddingInlineStart: 12 });

    vi.doUnmock('react-native');
  });

  it('should return paddingInlineEnd for web end padding', async () => {
    vi.doMock('react-native', () => ({
      I18nManager: { isRTL: false },
      Platform: { OS: 'web' },
    }));

    const { getLogicalPadding } = await import('./use-rtl');
    const result = getLogicalPadding('end', 12);
    expect(result).toEqual({ paddingInlineEnd: 12 });

    vi.doUnmock('react-native');
  });
});
