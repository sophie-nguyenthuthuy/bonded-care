# API guide

Base URL: `http://localhost:4000` in dev, `https://api.bondedcare.vn` in prod.
All endpoints under `/api/v1/`. Health is at `/health` (no prefix). Swagger UI
at `/docs` in dev only.

## Auth

```bash
# Register
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "hue@example.vn",
    "password": "Doi-mat-khau-manh-2025",
    "fullName": "Trần Thị Huệ",
    "phone": "+84901234567",
    "role": "CUSTOMER",
    "orgSlug": "default"
  }'
# → 201 { "accessToken": "...", "refreshToken": "...", "user": {...} }

# Login
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"hue@example.vn","password":"Doi-mat-khau-manh-2025"}'

# Refresh (rotated each call)
curl -X POST http://localhost:4000/api/v1/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"<opaque>"}'

# Me
curl http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer $ACCESS"
```

## Helpers — search & profile

```bash
# Filtered search
curl "http://localhost:4000/api/v1/helpers?skills=INFANT_CARE,COOKING_VN&minTrustScore=70&district=Cau%20Giay" \
  -H "Authorization: Bearer $ACCESS"

# Detail with trust breakdown
curl http://localhost:4000/api/v1/helpers/<id> \
  -H "Authorization: Bearer $ACCESS"
```

## KYC submit (helper)

```bash
curl -X POST http://localhost:4000/api/v1/kyc \
  -H "Authorization: Bearer $HELPER_ACCESS" \
  -H 'Content-Type: application/json' \
  -d '{
    "idType": "CCCD",
    "idNumber": "012345678901",
    "idFrontUrl": "s3://bonded-care/kyc/...",
    "idBackUrl":  "s3://bonded-care/kyc/...",
    "selfieUrl":  "s3://bonded-care/kyc/..."
  }'
```

The KYC provider calls back at `POST /api/v1/kyc/webhook` with an HMAC-signed
payload (`X-Bonded-Signature` header, sha256). Signature is verified with
timing-safe compare; the request is rejected on mismatch.

## Bookings — state machine

States: `DRAFT → REQUESTED → MATCHING → CONFIRMED → IN_PROGRESS → COMPLETED`.
Illegal transitions return 422 `unprocessable-entity` per RFC 7807.

```bash
# Create (DRAFT)
curl -X POST http://localhost:4000/api/v1/bookings \
  -H "Authorization: Bearer $CUSTOMER" \
  -H 'Content-Type: application/json' \
  -d '{
    "serviceType": "NANNY_HOURLY",
    "startAt": "2025-06-01T08:00:00+07:00",
    "endAt":   "2025-06-01T12:00:00+07:00",
    "addressId": "<addr-id>",
    "notesFromCustomer": "Bé 14 tháng, biết bò."
  }'

# Submit for matching
curl -X POST http://localhost:4000/api/v1/bookings/<id>/request \
  -H "Authorization: Bearer $CUSTOMER"

# Assign helper (ops or auto-match)
curl -X POST http://localhost:4000/api/v1/bookings/<id>/assign \
  -H "Authorization: Bearer $OPS" \
  -H 'Content-Type: application/json' \
  -d '{"helperProfileId":"<id>"}'

# Helper accepts → CONFIRMED
curl -X POST http://localhost:4000/api/v1/bookings/<id>/accept \
  -H "Authorization: Bearer $HELPER"

# Start, complete, cancel
curl -X POST http://localhost:4000/api/v1/bookings/<id>/start    -H "Authorization: Bearer $HELPER"
curl -X POST http://localhost:4000/api/v1/bookings/<id>/complete -H "Authorization: Bearer $HELPER"
curl -X POST http://localhost:4000/api/v1/bookings/<id>/cancel   -H "Authorization: Bearer $CUSTOMER" \
     -H 'Content-Type: application/json' -d '{"reason":"changed plans"}'
```

## Contract — three-party signing

```bash
# Generate (renders PDF, returns presigned URL)
curl -X POST http://localhost:4000/api/v1/contracts/from-booking/<bookingId> \
  -H "Authorization: Bearer $OPS"

# Each party signs (records signedAt; PDF hash check)
curl -X POST http://localhost:4000/api/v1/contracts/<id>/sign \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"signatureSvgBase64":"PHN2Zy4uLg=="}'
```

## Camera consent

```bash
# Register a camera (customer-owned)
curl -X POST http://localhost:4000/api/v1/cameras \
  -H "Authorization: Bearer $CUSTOMER" \
  -H 'Content-Type: application/json' \
  -d '{
    "label": "Phòng khách",
    "brand": "EZVIZ",
    "streamProtocol": "RTSP",
    "streamUrl": "rtsp://192.168.1.10:554/Streaming/Channels/101",
    "recordRetentionDays": 7
  }'
# → stream URL is AES-GCM encrypted server-side; only ciphertext stored.

# Attach to active booking (creates consent edge)
curl -X POST http://localhost:4000/api/v1/cameras/<id>/attach \
  -H "Authorization: Bearer $CUSTOMER" \
  -H 'Content-Type: application/json' \
  -d '{"bookingId":"<id>"}'

# Revoke consent
curl -X POST http://localhost:4000/api/v1/cameras/<id>/revoke \
  -H "Authorization: Bearer $CUSTOMER"
```

## Incidents

```bash
curl -X POST http://localhost:4000/api/v1/incidents \
  -H "Authorization: Bearer $CUSTOMER" \
  -H 'Content-Type: application/json' \
  -d '{
    "bookingId": "<id>",
    "severity": "HIGH",
    "category": "PROPERTY_DAMAGE",
    "description": "...",
    "evidenceUrls": ["s3://..."]
  }'
```

A `CRITICAL` severity report auto-escalates: it pages the on-call OPS user and
locks the helper's status to `SUSPENDED` until the investigation closes.

## BHXH

```bash
# Helper onboard (ops)
curl -X POST http://localhost:4000/api/v1/bhxh/registrations \
  -H "Authorization: Bearer $OPS" \
  -H 'Content-Type: application/json' \
  -d '{
    "helperProfileId": "<id>",
    "bhxhNumber": "0123456789",
    "employerEntity": "PLATFORM",
    "monthlySalaryVnd": 6000000
  }'

# Compute (preview) contribution
curl "http://localhost:4000/api/v1/bhxh/registrations/<id>/preview?year=2025&month=6" \
  -H "Authorization: Bearer $OPS"
```

## Errors (RFC 7807)

```json
{
  "type": "https://bondedcare.vn/errors/booking/invalid-transition",
  "title": "Invalid state transition",
  "status": 422,
  "detail": "Cannot move booking from COMPLETED to IN_PROGRESS",
  "instance": "/api/v1/bookings/abc/start",
  "code": "BOOKING_INVALID_TRANSITION"
}
```

## Rate limits

- `short`: 20 requests / second / IP+user
- `long`: 300 requests / minute / IP+user
- `/auth/login` is additionally limited to 5 / minute / IP.

429 responses include a `Retry-After` header.
