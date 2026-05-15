# Architecture

## Why this shape

Bonded Care is a two-sided marketplace where the platform is the trust anchor:
customers do not pick helpers blindly — they pick from a pool that the platform
has verified, insured, trained, and enrolled in BHXH. The architecture mirrors
that: every helper-facing object (KYC record, background check, certification,
contract, insurance policy, BHXH registration) is a first-class entity, and the
trust score that the customer sees is a function of those entities, computed by
a separate domain package so it can be reused in offline batch jobs.

## Topology

```
                       ┌──────────────────────┐
                       │   bondedcare.vn      │  (NGINX / cert-manager)
                       └─────────┬────────────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        │                        │                        │
        ▼                        ▼                        ▼
  ┌──────────┐            ┌──────────┐             ┌──────────┐
  │  web     │  HTTP/JSON │  api     │  Bull/Redis │ worker   │
  │ Next.js  │ ─────────► │ NestJS   │ ──────────► │ NestJS   │
  │  (SSR)   │            │ (REST)   │             │ (Queues) │
  └──────────┘            └────┬─────┘             └────┬─────┘
                               │                        │
                  ┌────────────┼────────────────────────┘
                  ▼            ▼            ▼
            ┌──────────┐ ┌──────────┐ ┌──────────┐
            │ Postgres │ │  Redis   │ │   S3     │
            │   16     │ │    7     │ │ (MinIO)  │
            └──────────┘ └──────────┘ └──────────┘
                  │
                  ▼
            ┌──────────┐ external providers
            │  KYC     │  • VNPT eKYC / FPT eKYC
            │  BgCheck │  • Sở Tư pháp (Lý lịch tư pháp)
            │  Pay     │  • VNPay / MoMo / ZaloPay
            │  Insurer │  • Bảo Việt / PVI / Bảo Minh
            │  BHXH    │  • bhxh.gov.vn
            └──────────┘
```

## Multi-tenancy

Tenant = `Organization` (typically the platform operator per country/city /
franchise). Every domain row carries `orgId`. `TenancyInterceptor` extracts the
caller's `orgId` from the JWT and attaches it to the async request context;
services pass it to Prisma queries explicitly (no global filter — we want to be
able to read across tenants in admin contexts on purpose, so the filter is
opt-in rather than opt-out).

## Layering

```
HTTP  →  Controller  →  Service  →  Prisma  →  Postgres
                ↓
              DTOs (class-validator)
                ↓
       Shared Zod schemas (@bonded-care/shared) used by web client
```

Cross-cutting concerns:

| Concern         | Implementation                                              |
| --------------- | ----------------------------------------------------------- |
| Auth            | JWT access (15m) + opaque refresh (30d, hashed) in DB       |
| RBAC            | `@Roles()` decorator + `RolesGuard`                         |
| Tenant scoping  | `TenancyInterceptor` + explicit `orgId` in service calls    |
| Validation      | `class-validator` on DTOs, Zod on shared cross-boundary     |
| Error format    | RFC 7807 problem+json via `AllExceptionsFilter`             |
| Logging         | Pino, with PII redaction (CCCD, BHXH, stream URL, secrets)  |
| Audit trail    | `AuditInterceptor` writes to `AuditLog` (best-effort)       |
| Rate limiting  | `@nestjs/throttler` (20/s short, 300/min long, per IP+user) |
| Queues          | BullMQ over Redis, separate worker process                  |
| Health          | `@nestjs/terminus` (DB + Redis)                              |

## Trust engine

Lives in `packages/trust-engine` as a pure TypeScript module — zero runtime
deps beyond what it computes on. Inputs: a `HelperFacts` object built by the
API. Output: an integer 0–100 + a breakdown the UI can render.

The formula is intentionally simple so it is auditable:

```
trustScore =
    (kycPassed       ? 30 : 0)
  + (bgClear         ? 25 : 0)
  + min(15, activeCertCount * 5)
  + min(15, tenureMonths * 0.5)
  + (ratingCount >= 10 ? (avgRating - 4) * 15 : 0)   // boost or penalty
```

Capped at 100, floored at 0. The constants are in `rules.ts`; tests in
`trust-score.spec.ts` cover the boundary conditions.

## Camera consent

A `Camera` belongs to a customer's household. It is **never** linked to a
helper directly — the consent edge is the active `Booking`. When a booking
becomes `CONFIRMED`, the customer is prompted to attach one or more cameras to
that booking; when it moves to `COMPLETED` or `CANCELLED`, the consent edge is
released and the helper loses any preview access. The stream URL itself is
stored AES-GCM-encrypted with `ENCRYPTION_KEY`; only the household can decrypt
it. The platform stores a derived hash for incident triage but cannot view the
stream without the household's session.

## BHXH

See [bhxh-compliance.md](./bhxh-compliance.md).

## Failure modes

- **DB down**: API returns 503 on `/health/ready`, k8s stops sending traffic.
- **Redis down**: Throttler degrades open, queues stop. Bookings still work.
- **KYC provider down**: helper sign-up returns 503 for the KYC submit step;
  customer-facing helper search still works (it reads cached KYC status).
- **VNPay down**: customers can still create bookings; only the payment step
  fails. We do not move money outside the payment provider; nothing to retry.

## Data retention

- KYC documents: 5 years from last booking, then purged (Nghị định 13/2023).
- Camera stream URLs: revoked on booking end; no recordings stored by us.
- BHXH receipts: 10 years (Vietnamese tax law minimum).
- Audit log: 2 years hot, then cold storage.
