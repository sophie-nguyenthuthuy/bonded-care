# Contributing to Bonded Care

Thanks for considering a contribution! Bonded Care is a Vietnamese institutional-trust platform for domestic helpers and nannies — every change touches sensitive personal data and live human relationships, so we move carefully.

## Ground rules

- All identifying information (CCCD, BHXH number, full names, addresses) is treated as sensitive PII under **Nghị định 13/2023/NĐ-CP** (Vietnam Personal Data Protection Decree). Default to masking, redacting in logs, and hashing at rest.
- Customer-facing strings are Vietnamese. Identifiers, comments, and commit messages are English.
- All money is **Int** in VND. Never use Float for monetary values.
- Soft-delete with `deletedAt` on user-visible entities; hard-delete only via admin tooling with an audit log entry.

## Workflow

1. Fork or branch from `main`. Branch names follow `feat/<slug>`, `fix/<slug>`, `chore/<slug>`.
2. Run `pnpm install` once, then:
   - `pnpm dev` — runs API (4000) + web (3000) in watch mode.
   - `pnpm test` — Vitest across the monorepo.
   - `pnpm typecheck` — TS strict across all packages.
   - `pnpm lint` — ESLint flat-config.
3. Write or update tests for any logic change. Critical paths (auth, booking state machine, BHXH calculator, trust score) require tests.
4. Update `docs/*.md` when you change an API contract or domain rule.
5. Open a PR with a description that includes: *what*, *why*, *how it was tested*, and *Vietnamese-law impact* if applicable.

## Commit style

Conventional commits: `type(scope): subject`.

Examples:

- `feat(bhxh): add monthly contribution batch processor`
- `fix(auth): rotate refresh token on each refresh`
- `docs(api): document VNPay webhook signature format`

## Code review checklist

- [ ] No PII in logs (use Pino redaction paths).
- [ ] All money values are `Int` VND.
- [ ] `orgId` scoping enforced on every Prisma `where`.
- [ ] DTOs use `class-validator`; responses are typed.
- [ ] Webhook handlers verify HMAC with timing-safe compare.
- [ ] Tests cover the happy path and at least one failure path.

## Security disclosures

See `SECURITY.md`. Do **not** open GitHub issues for security findings.
