# Bonded Care 🏠

> **Vietnamese institutional-trust platform for domestic helpers & nannies.** KYC + lý lịch tư pháp + camera giám sát + bảo hiểm + đào tạo + BHXH bắt buộc — everything Btaskee doesn't do.

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue.svg)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-20.11+-339933.svg)](.nvmrc)

---

## English overview

Bonded Care is a Vietnamese marketplace for institutional-grade domestic help — full-time nannies, live-in helpers, postpartum carers, and elderly companions. We differentiate from Btaskee, JupViec, and informal classifieds on **institutional trust**:

| Pillar | What we do |
|---|---|
| **KYC** | Government-grade eKYC (VNPT / FPT) — CCCD + selfie + liveness, OCR'd & verified. |
| **Background check** | Phiếu Lý lịch Tư pháp Số 1/Số 2 (Vietnamese police clearance) on file. |
| **Camera monitoring** | Customer-controlled RTSP/HLS streams with encrypted URLs and revocable consent. |
| **Insurance** | Helper accident, customer liability, and theft coverage tied to each booking. |
| **Certification training** | Infant care, elder care, first aid, CPR, food safety — verified certificates. |
| **BHXH enrolment** | Mandatory social insurance per Luật BHXH 2024 (in force 2025) — platform handles employer contributions. |

We charge a higher take rate than informal marketplaces. Customers pay for *trust* — they get carers they'd hand their children to.

## Tổng quan tiếng Việt

Bonded Care là nền tảng cung cấp người giúp việc và bảo mẫu được xác thực ở chuẩn tổ chức tại Việt Nam. Khác với Btaskee, JupViec hay các nhóm Zalo tự phát, chúng tôi xây dựng niềm tin bằng tổ chức:

- **Xác thực eKYC** cấp ngân hàng (CCCD + selfie + liveness, OCR đối chiếu).
- **Lý lịch tư pháp** Số 1/Số 2 do Sở Tư pháp cấp, lưu hồ sơ.
- **Camera giám sát** RTSP/HLS do khách hàng kiểm soát, URL mã hoá, có thể thu hồi bất kỳ lúc nào.
- **Bảo hiểm** tai nạn cho người giúp việc, trách nhiệm dân sự cho hộ gia đình, bảo hiểm mất cắp.
- **Đào tạo có chứng chỉ** chăm sóc trẻ sơ sinh, người cao tuổi, sơ cấp cứu, CPR, an toàn thực phẩm.
- **Đóng BHXH bắt buộc** theo Luật BHXH 2024 (có hiệu lực 2025) — nền tảng xử lý đóng góp phía sử dụng lao động.

---

## Architecture

```
┌─────────────────┐        ┌─────────────────┐
│  Next.js 15 web │ ─────▶ │  NestJS 10 API  │
│  App Router VN  │        │  REST /api/v1   │
│  (Tailwind)     │ ◀───── │  Swagger /docs  │
└─────────────────┘        └────────┬────────┘
                                    │
              ┌─────────────────────┼─────────────────────┐
              ▼                     ▼                     ▼
       ┌────────────┐        ┌──────────────┐     ┌──────────────┐
       │ Postgres 16│        │   Redis 7    │     │   MinIO/S3   │
       │  (Prisma)  │        │   (BullMQ)   │     │  (evidence)  │
       └────────────┘        └──────┬───────┘     └──────────────┘
                                    │
                            ┌───────┴────────┐
                            │ Worker process │ kyc-poll
                            │ (Nest context) │ bhxh-monthly
                            └────────────────┘ payout-batch
                                               notification
```

External providers (all behind adapters under `apps/api/src/**/*.adapter.ts`):

- **eKYC**: VNPT eKYC, FPT.AI eKYC (mock adapter ships by default).
- **Background check**: Sở Tư pháp manual workflow today; integration-ready interface for future automation.
- **Payments**: VNPay (HMAC SHA256 signed), MoMo, ZaloPay.
- **SMS / Zalo OA**: stubbed in `notification.processor.ts`.

## Tech stack

| Layer | Choice |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Backend | NestJS 10, Fastify-on-Express, Pino, Helmet, `@nestjs/throttler`, BullMQ |
| Frontend | Next.js 15 App Router, React 19, Tailwind 3, TanStack Query, react-hook-form + Zod |
| Database | Postgres 16, Prisma 5, citext + pgcrypto extensions |
| Cache / Queue | Redis 7, BullMQ |
| Validation | Zod (env + cross-app DTOs), class-validator (NestJS DTOs) |
| Auth | Argon2id passwords, JWT access (15m) + opaque refresh (30d, sha256-hashed in DB) |
| Tests | Vitest |
| Container | Docker multi-stage, distroless-style alpine, non-root user |

## Domain model summary

```
Organization (tenant)
  └── User ──── RefreshToken
        ├── CustomerProfile ──── Address[]
        │                   └─── Camera[]
        └── HelperProfile ─── KycRecord
                          ├── BackgroundCheck
                          ├── Certification[]
                          ├── TrainingEnrollment[]
                          ├── BhxhRegistration ── BhxhContribution[]
                          └── InsurancePolicy[]

Booking ─── Contract ── Payment ── Payout
        └── IncidentReport ── InsuranceClaim
        └── Review
```

See `apps/api/prisma/schema.prisma` for the full schema and `docs/architecture.md` for module decomposition.

## Getting started

### Prerequisites

- Node.js 20.11+ (`nvm use`).
- pnpm 9+ (`corepack enable && corepack prepare pnpm@9.12.0 --activate`).
- Docker + Docker Compose (for Postgres, Redis, MinIO, MailHog).

### First-run

```bash
# 1. clone
git clone https://github.com/your-org/bonded-care.git
cd bonded-care

# 2. env
cp .env.example .env

# 3. bring up infra (postgres / redis / minio / mailhog)
pnpm compose:up

# 4. install
pnpm install

# 5. generate Prisma client + run migrations + seed
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 6. dev — runs API on :4000 and web on :3000
pnpm dev
```

Open:

- Web: <http://localhost:3000>
- API: <http://localhost:4000/api/v1>
- Swagger: <http://localhost:4000/docs>
- MailHog: <http://localhost:8025>
- MinIO console: <http://localhost:9001>

## Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `NODE_ENV` | yes | `development` | `development` / `test` / `production` |
| `LOG_LEVEL` | no | `info` | Pino levels |
| `API_HOST` / `API_PORT` | yes | `0.0.0.0` / `4000` | |
| `CORS_ORIGINS` | yes | `http://localhost:3000` | Comma-separated |
| `DATABASE_URL` | yes | — | Postgres connection string |
| `REDIS_URL` | yes | `redis://localhost:6379` | |
| `QUEUE_PREFIX` | no | `bonded-care` | BullMQ namespace |
| `JWT_ACCESS_SECRET` | yes | — | ≥32 chars |
| `JWT_REFRESH_SECRET` | yes | — | ≥32 chars |
| `JWT_ACCESS_TTL` | no | `15m` | |
| `JWT_REFRESH_TTL` | no | `30d` | |
| `ENCRYPTION_KEY` | yes | — | 32-byte hex for AES-GCM (camera URLs) |
| `KYC_PROVIDER` | no | `MOCK` | `MOCK` / `VNPT_EKYC` / `FPT_EKYC` |
| `KYC_WEBHOOK_SECRET` | yes | — | HMAC shared secret |
| `BG_CHECK_PROVIDER` | no | `MOCK` | |
| `PAYMENT_PROVIDER` | no | `MOCK` | `MOCK` / `VNPAY` / `MOMO` / `ZALOPAY` |
| `VNPAY_TMN_CODE` | conditional | — | Required if `PAYMENT_PROVIDER=VNPAY` |
| `VNPAY_HASH_SECRET` | conditional | — | |
| `VNPAY_RETURN_URL` | conditional | — | |
| `S3_ENDPOINT` / `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` | yes | — | S3-compatible (MinIO in dev) |
| `SENTRY_DSN` | no | — | Error reporting |

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run API + web with hot reload. |
| `pnpm build` | Build every workspace (Turborepo cached). |
| `pnpm lint` | ESLint flat-config across the monorepo. |
| `pnpm typecheck` | `tsc --noEmit` across the monorepo. |
| `pnpm test` | Vitest across all packages. |
| `pnpm db:generate` | `prisma generate`. |
| `pnpm db:migrate` | `prisma migrate dev`. |
| `pnpm db:seed` | Seed minimal demo data (one org, two helpers, one customer). |
| `pnpm db:reset` | Drop and recreate the dev DB. |
| `pnpm compose:up/down/logs` | Manage local infra. |
| `pnpm format` | Prettier write. |

## Project layout

```
bonded-care/
├── apps/
│   ├── api/                       NestJS API + workers
│   │   ├── prisma/                schema.prisma + seed.ts
│   │   └── src/
│   │       ├── auth/              register/login/refresh/logout
│   │       ├── helpers/           helper directory + trust score
│   │       ├── kyc/               eKYC submit + webhook
│   │       ├── background-check/  lý lịch tư pháp
│   │       ├── certifications/    training certs
│   │       ├── training/          courses + enrolments
│   │       ├── bookings/          state-machine
│   │       ├── contracts/         3-party PDF signing
│   │       ├── cameras/           encrypted streams
│   │       ├── incidents/         severity-tiered triage
│   │       ├── insurance/         policies + claims
│   │       ├── bhxh/              monthly contribution batch
│   │       ├── payments/          VNPay HMAC
│   │       ├── payouts/           weekly batched, BHXH-deducted
│   │       ├── reviews/           post-booking
│   │       ├── audit/             AuditLog interceptor
│   │       ├── admin/             ops dashboards
│   │       ├── health/            terminus (DB + Redis)
│   │       ├── common/            filters/guards/pipes/decorators
│   │       ├── config/            Zod-validated env loader
│   │       ├── prisma/            PrismaService
│   │       ├── tenancy/           orgId interceptor
│   │       ├── queues/            BullMQ processors
│   │       ├── main.ts            HTTP entrypoint
│   │       └── worker.ts          worker entrypoint
│   └── web/                       Next.js 15 App Router, Vietnamese UI
│       └── src/app/
│           ├── (marketing)/       public landing
│           ├── (auth)/            đăng nhập / đăng ký
│           ├── (app)/             customer & helper shell
│           ├── (helper)/          helper portal
│           └── (admin)/           ops console
├── packages/
│   ├── shared/                    Zod schemas + enums + VND helpers
│   └── trust-engine/              Trust-score formula (testable, reusable)
├── infra/
│   ├── docker/                    compose + Dockerfiles
│   └── k8s/                       sample manifests
├── .github/workflows/             ci / codeql / deploy
└── docs/                          architecture / security / bhxh / api
```

## Security model

- **Authentication**: argon2id password hashing; JWT (HS256) access tokens (15m); opaque refresh tokens stored as sha256 hashes, rotated on use, revoked on logout.
- **Authorization**: roles ADMIN / OPS / CUSTOMER / HELPER, enforced via `RolesGuard` + `@Roles()` decorator. `orgId` is required on every Prisma query for tenant isolation.
- **PII at rest**: national-ID numbers stored as masked + hashed; camera stream URLs AES-GCM-encrypted with `ENCRYPTION_KEY`; refresh tokens and API keys hashed.
- **Webhooks**: VNPay and KYC webhooks verify HMAC SHA256 with timing-safe compare and require an idempotency key.
- **Audit log**: every write to mutable, sensitive entities is recorded in `AuditLog` (actor, before, after, ip, ua). Failures are best-effort — they don't block user flow but are warned in logs.
- **Logging**: Pino with redaction for `authorization`, `cookie`, `password`, `passwordHash`, `credentials`, `secret`, `idNumber`, `bhxhNumber`.
- **Rate limiting**: `@nestjs/throttler` global (20 req/s short, 300 req/min long).

## Legal & compliance

- **Luật BHXH 2024** (in force from 01/01/2025): household domestic workers are within the scope of compulsory social insurance. Bonded Care registers and contributes on the platform's account for every active helper. See `docs/bhxh-compliance.md`.
- **Nghị định 13/2023/NĐ-CP** — Personal Data Protection: customer consent for camera access is collected per-booking; helpers can request data export/deletion subject to active-contract retention.
- **Bộ luật Lao động 2019** — Labour Code: contracts follow Article 16 (form & content) for household services.
- **Luật An ninh mạng 2018**: data stored in Vietnam (VNG Cloud / Viettel IDC in production).

## Roadmap

- [x] M0: Schema, auth, helper directory, booking state machine.
- [x] M0: KYC + background-check mock pipeline.
- [x] M0: BHXH monthly contribution calculator + queue.
- [ ] M1: VNPay + MoMo live integration.
- [ ] M1: VNPT eKYC live integration.
- [ ] M2: Mobile app (Helper) — React Native.
- [ ] M2: Camera live-view embed (Hikvision Ezviz cloud).
- [ ] M3: AI matching (skills × neighbourhood × language).
- [ ] M3: Multi-city expansion (Đà Nẵng, Hà Nội franchises as Organizations).

## License

[MIT](LICENSE)
