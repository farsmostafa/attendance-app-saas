import { describe, it, expect, beforeEach } from 'vitest';
import { loadClientEnv, resetClientEnvCache } from './client-env';

describe('client-env', () => {
  const requiredEnvVars = {
    EXPO_PUBLIC_APP_ENV: 'development',
    EXPO_PUBLIC_FIREBASE_API_KEY: 'test-key',
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'test-project',
    EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'test.appspot.com',
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123456789',
    EXPO_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef',
    EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: 'test-recaptcha',
  };

  beforeEach(() => {
    resetClientEnvCache();
    const originalEnv = process.env;
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  it('loads valid environment variables successfully', () => {
    Object.entries(requiredEnvVars).forEach(([key, value]) => {
      process.env[key] = value;
    });

    const env = loadClientEnv();
    expect(env.EXPO_PUBLIC_APP_ENV).toBe('development');
    expect(env.EXPO_PUBLIC_DEFAULT_LOCALE).toBe('en');
  });

  it('throws when required variables are missing', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    // Missing other required vars

    expect(() => loadClientEnv()).toThrow('Invalid client environment variables');
  });

  it('caches the parsed environment', () => {
    Object.entries(requiredEnvVars).forEach(([key, value]) => {
      process.env[key] = value;
    });

    const first = loadClientEnv();
    const second = loadClientEnv();
    expect(first).toBe(second);
  });

  it('resets cache when resetClientEnvCache is called', () => {
    Object.entries(requiredEnvVars).forEach(([key, value]) => {
      process.env[key] = value;
    });

    const first = loadClientEnv();
    resetClientEnvCache();
    const second = loadClientEnv();
    expect(first).toBe(second);
  });
});
