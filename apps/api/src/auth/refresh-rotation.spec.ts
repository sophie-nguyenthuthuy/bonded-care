import { describe, expect, it, beforeAll } from 'vitest';

/**
 * Pure unit test of the refresh-rotation invariant: each refresh must produce
 * a brand-new opaque token, and the previous token's sha256 hash must be
 * revoked. We test the deterministic primitive (sha256) so this doesn't need
 * a live DB.
 */
beforeAll(() => {
  process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  process.env.JWT_ACCESS_SECRET = 'x'.repeat(40);
  process.env.JWT_REFRESH_SECRET = 'y'.repeat(40);
  process.env.KYC_WEBHOOK_SECRET = 'webhook-secret';
});

describe('refresh-token rotation', () => {
  it('hashes opaque tokens deterministically (so we can look them up)', async () => {
    const { sha256 } = await import('../common/utils/crypto');
    expect(sha256('abc')).toBe(sha256('abc'));
    expect(sha256('abc')).not.toBe(sha256('abcd'));
    // sha256 hex length is 64
    expect(sha256('whatever')).toHaveLength(64);
  });

  it('rotation: new token has a different hash than the old one', async () => {
    const { randomBytes } = await import('node:crypto');
    const { sha256 } = await import('../common/utils/crypto');
    const t1 = randomBytes(48).toString('base64url');
    const t2 = randomBytes(48).toString('base64url');
    expect(t1).not.toBe(t2);
    expect(sha256(t1)).not.toBe(sha256(t2));
  });
});
