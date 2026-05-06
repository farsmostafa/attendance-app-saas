import { describe, it, expect, beforeEach } from 'vitest';
import { loadFunctionsEnv, resetFunctionsEnvCache } from './functions-env';

describe('functions-env', () => {
  beforeEach(() => {
    resetFunctionsEnvCache();
    vi.resetModules();
  });

  it('loads valid environment variables successfully', () => {
    process.env.APP_ENV = 'development';

    const env = loadFunctionsEnv();
    expect(env.APP_ENV).toBe('development');
    expect(env.AUDIT_LOG_LEVEL).toBe('info');
  });

  it('throws when APP_ENV is missing', () => {
    delete process.env.APP_ENV;

    expect(() => loadFunctionsEnv()).toThrow('Invalid functions environment variables');
  });

  it('accepts optional FIREBASE_ADMIN_SERVICE_ACCOUNT', () => {
    process.env.APP_ENV = 'production';
    process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT = '{"type":"service_account"}';

    const env = loadFunctionsEnv();
    expect(env.FIREBASE_ADMIN_SERVICE_ACCOUNT).toBe('{"type":"service_account"}');
  });

  it('caches the parsed environment', () => {
    process.env.APP_ENV = 'staging';

    const first = loadFunctionsEnv();
    const second = loadFunctionsEnv();
    expect(first).toBe(second);
  });

  it('resets cache when resetFunctionsEnvCache is called', () => {
    process.env.APP_ENV = 'development';

    const first = loadFunctionsEnv();
    resetFunctionsEnvCache();
    const second = loadFunctionsEnv();
    expect(first).toBe(second);
  });
});
