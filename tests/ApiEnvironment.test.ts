import { describe, expect, it } from 'vitest';
import { adminSessionStorageKeys, resolveApiBaseUrl } from '../src/config/apiEnvironment';

describe('admin API environment configuration', () => {
  it('separates staging/production credentials while preserving the existing dev session', () => {
    expect(adminSessionStorageKeys('development').token).toBe('admin_access_token');
    expect(adminSessionStorageKeys('test')).toEqual(adminSessionStorageKeys('development'));
    expect(new Set(['development', 'staging', 'production'].map(mode => adminSessionStorageKeys(mode).session)).size).toBe(3);
    expect(adminSessionStorageKeys('staging').revocations).not.toBe(adminSessionStorageKeys('production').revocations);
  });
  it('rejects misspelled deployment modes instead of silently enabling dev rules', () => {
    expect(() => resolveApiBaseUrl('/api/v1', 'prod')).toThrow();
    expect(() => adminSessionStorageKeys('prod')).toThrow();
  });
  it('requires HTTPS for the deployed admin page, including same-origin APIs', () => {
    for (const mode of ['staging', 'production']) {
      expect(() => resolveApiBaseUrl('/api/v1', mode, 'http://admin.example.test')).toThrow();
      expect(resolveApiBaseUrl('/api/v1', mode, 'https://admin.example.test')).toBe('/api/v1');
    }
    expect(resolveApiBaseUrl('/api/v1', 'development', 'http://localhost:5173')).toBe('/api/v1');
  });
  it('defaults to a same-origin API and preserves the development proxy path', () => {
    for (const mode of ['development', 'test', 'staging', 'production']) expect(resolveApiBaseUrl(undefined, mode)).toBe('/api/v1');
    expect(resolveApiBaseUrl('/api/v1/', 'production')).toBe('/api/v1');
    expect(resolveApiBaseUrl('http://localhost:8080/api/v1/', 'development')).toBe('http://localhost:8080/api/v1');
  });
  it('accepts explicit HTTPS deployment APIs', () => {
    for (const mode of ['staging', 'production']) expect(resolveApiBaseUrl(`https://${mode}.example.test/api/v1`, mode)).toBe(`https://${mode}.example.test/api/v1`);
  });
  it('rejects dev-only endpoints in staging and production', () => {
    for (const mode of ['staging', 'production']) for (const value of ['http://api.example.test/api/v1', 'https://localhost/api/v1', 'https://127.0.0.1/api/v1', 'https://[::1]/api/v1', 'https://10.0.2.2/api/v1']) expect(() => resolveApiBaseUrl(value, mode)).toThrow();
  });
  it('rejects empty, malformed and credential-bearing API URLs', () => {
    for (const value of ['', '//evil.example.test/api/v1', '/api', 'https://api.example.test/api', 'https://user:pass@api.example.test/api/v1', 'https://api.example.test/api/v1?secret=1', 'https://api.example.test/api/v1#fragment']) expect(() => resolveApiBaseUrl(value, 'development')).toThrow();
  });
});
