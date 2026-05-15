# Security Policy

Bonded Care handles sensitive personal data of Vietnamese households and domestic workers — including national-ID numbers (CCCD/CMND), camera streams inside private homes, and BHXH (social insurance) enrolment records. We take security findings seriously.

## Reporting a vulnerability

Email **security@bonded-care.vn** with:

- A description of the issue, including how it was discovered.
- Reproduction steps or a proof-of-concept.
- The component affected (API, web, worker, infra).
- Your name / handle for credit if desired.

You should receive an acknowledgement within **72 hours**. We aim to confirm or refute the report within **7 days** and ship a fix or mitigation within **30 days** depending on severity.

Please do **not**:

- Open a public GitHub issue.
- Test against production with real PII.
- Exfiltrate or retain customer data beyond what's needed to demonstrate the issue.

## Scope

In scope: `apps/api`, `apps/web`, `packages/*`, `infra/*`, public-facing deployments at `*.bonded-care.vn`.

Out of scope: third-party services (VNPT eKYC, VNPay, etc.), social-engineering, denial-of-service.

## Hall of fame

Researchers who report a valid finding and follow responsible disclosure are listed in `docs/security.md` (with permission).

## Compliance

Bonded Care is designed to comply with:

- **Nghị định 13/2023/NĐ-CP** — Personal Data Protection.
- **Luật BHXH 2024** (in force 2025) — mandatory social insurance for household domestic workers.
- **Luật An ninh mạng 2018** — Cybersecurity Law (data localisation).
