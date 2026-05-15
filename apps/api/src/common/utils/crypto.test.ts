import { describe, expect, it, beforeAll } from 'vitest';

beforeAll(() => {
  process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  process.env.JWT_ACCESS_SECRET = 'x'.repeat(40);
  process.env.JWT_REFRESH_SECRET = 'y'.repeat(40);
  process.env.KYC_WEBHOOK_SECRET = 'webhook-secret';
});

describe('crypto utils', () => {
  it('round-trips AES-GCM encrypt/decrypt', async () => {
    const { encrypt, decrypt } = await import('./crypto');
    const ct = encrypt('rtsp://admin:pass@192.168.1.10/stream1');
    expect(decrypt(ct)).toBe('rtsp://admin:pass@192.168.1.10/stream1');
  });

  it('masks ID numbers with stars in the middle', async () => {
    const { maskId } = await import('./crypto');
    expect(maskId('012345678912')).toBe('012******912');
    expect(maskId('123')).toBe('***');
  });

  it('timingSafeEqualHex returns false on length mismatch', async () => {
    const { timingSafeEqualHex } = await import('./crypto');
    expect(timingSafeEqualHex('abcd', 'abcdef')).toBe(false);
    expect(timingSafeEqualHex('deadbeef', 'deadbeef')).toBe(true);
  });
});
