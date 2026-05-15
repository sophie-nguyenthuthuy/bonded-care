# Security model

Bonded Care holds three classes of sensitive data: government IDs (CCCD/CMND
numbers), criminal records (Phiếu Lý lịch Tư pháp), and household surveillance
URLs. This document is the canonical description of how each is handled.

## Threat model

| Asset                  | Threat                                  | Control                                                   |
| ---------------------- | --------------------------------------- | --------------------------------------------------------- |
| CCCD / passport number | Database leak                           | Stored as one-way hash; masked display; field-level audit |
| Selfie + ID photo      | S3 leak                                 | Encrypted at rest; signed-URL access ≤ 5 min              |
| Lý lịch tư pháp PDF    | Insider lookup                          | RBAC: only OPS+ADMIN; every read logged in AuditLog       |
| Camera stream URL      | Account takeover → unauthorized viewing | AES-GCM encrypted with `ENCRYPTION_KEY`; per-booking consent edge; revocation on booking end |
| Refresh token          | Token theft                             | Stored as argon2 hash; rotated on every use               |
| API key                | Repo / log leak                         | Stored as hash; scopes; rate-limited per key              |
| Payment payload        | Replay / signature forge                | HMAC-SHA256 verification, timing-safe compare; nonce check |
| BHXH number            | PII leak                                | Redacted in logs; encrypted in DB; never returned to web  |

## Authentication

- Passwords: argon2id, `memoryCost: 2^16`, `timeCost: 3`, `parallelism: 1`.
- Access tokens: JWT (HS256), 15 minute TTL, `aud` = `bonded-care-api`,
  contains `userId`, `orgId`, `role`. Stored client-side in an httpOnly,
  Secure, SameSite=Lax cookie set by the Next.js proxy route, never localStorage.
- Refresh tokens: opaque 256-bit, sha256-hashed in DB. Rotated on every use
  (used row is `revokedAt`-stamped and a fresh row is inserted in the same
  transaction). Token reuse triggers revocation of the whole family.
- Rate limits on `/auth/login`: 5 attempts per IP per minute, 20 per IP per
  hour. Backed by Redis.

## Authorization (RBAC)

| Role      | Capabilities                                                              |
| --------- | ------------------------------------------------------------------------- |
| ADMIN    | Everything within their `orgId`, including reading sensitive PII fields   |
| OPS       | Read/write everything except billing & role assignments                   |
| CUSTOMER | CRUD on own bookings, own cameras, own profile, view own helpers' public profile |
| HELPER   | View own profile, accept/decline bookings, view own schedule               |

Tenant isolation is enforced by `TenancyInterceptor` + explicit `orgId` in
every Prisma query. There is no global filter — we want admin cross-tenant
reads to be a deliberate code path, not an accidental one.

## Cryptography

- `ENCRYPTION_KEY`: 32 bytes (64 hex chars), stored in secrets manager only,
  rotated annually. Used with AES-256-GCM for camera stream URLs and any other
  field-level encrypted columns. Each ciphertext is `nonce || ciphertext || tag`
  base64-encoded. See `apps/api/src/common/utils/crypto.ts`.
- TLS: Let's Encrypt via cert-manager. HSTS 1y with preload.
- Webhooks: every external callback (KYC, payment, bg-check) is verified with
  HMAC-SHA256 and `crypto.timingSafeEqual`. Replay protected by a `nonce` field
  and a 5-minute window check.

## Audit

`AuditInterceptor` writes to the `AuditLog` table on every write operation. It
captures: `actorUserId`, `orgId`, `action`, `entityType`, `entityId`, `before`,
`after` (with PII fields redacted), `ip`, `userAgent`. Audit writes are
best-effort — a failure does **not** roll back the user operation — but a
failure is logged at `error` level so it surfaces.

## Network

- API: only port 4000 exposed; no debug routes in production (Swagger is gated
  on `NODE_ENV !== 'production'`).
- Web: only port 3000 exposed; no source maps in production builds.
- Egress from API pod is allow-listed by NetworkPolicy in real clusters (KYC
  provider, payment provider, BHXH gateway, S3, Sentry). Not enforced in the
  shipped manifests — left as an exercise for the operator.

## Secrets

Never in repo. Local dev: `.env`. CI: GitHub Actions secrets. Cluster:
sealed-secrets or external-secrets-operator. The `.env.example` file enumerates
every required env var with a brief description and a safe placeholder.

## Compliance posture

- **Nghị định 13/2023/NĐ-CP** (Personal Data Protection): consent is recorded
  per-purpose on registration; PII export and deletion endpoints exist under
  `/api/v1/users/me/data` (export) and `/api/v1/users/me` (DELETE).
- **Luật BHXH 2024** (effective 2025): every active helper has a
  `BhxhRegistration`; monthly contributions are computed by the platform and
  filed on the helper's behalf. See [bhxh-compliance.md](./bhxh-compliance.md).
- **Bộ luật Lao động**: every booking generates a `Contract` signed by all
  three parties (customer, helper, platform) before the helper is allowed to
  start work.

## Reporting a vulnerability

See [/SECURITY.md](../SECURITY.md). TL;DR: `security@bondedcare.vn`, PGP key
fingerprint in that file, 90-day coordinated disclosure.
