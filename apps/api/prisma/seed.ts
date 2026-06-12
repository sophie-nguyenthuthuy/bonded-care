/**
 * Minimal seed: one Organization, one admin user, one customer, two helpers.
 * Idempotent — running twice does not duplicate rows.
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const org = await prisma.organization.upsert({
    where: { slug: 'bonded-care-sgn' },
    create: { name: 'Bonded Care Sài Gòn', slug: 'bonded-care-sgn' },
    update: {},
  });

  const passwordHash = await argon2.hash('changeme-please-1');

  const admin = await prisma.user.upsert({
    where: { orgId_email: { orgId: org.id, email: 'admin@bonded-care.vn' } },
    create: {
      orgId: org.id,
      email: 'admin@bonded-care.vn',
      passwordHash,
      fullName: 'Admin Bonded Care',
      role: 'ADMIN',
      phone: '0900000001',
    },
    update: {},
  });

  const customerUser = await prisma.user.upsert({
    where: { orgId_email: { orgId: org.id, email: 'chi.mai@example.vn' } },
    create: {
      orgId: org.id,
      email: 'chi.mai@example.vn',
      passwordHash,
      fullName: 'Chị Mai',
      role: 'CUSTOMER',
      phone: '0901111111',
    },
    update: {},
  });
  const customer = await prisma.customerProfile.upsert({
    where: { userId: customerUser.id },
    create: { userId: customerUser.id, householdSize: 4, hasChildren: true },
    update: {},
  });

  await prisma.address.upsert({
    where: { id: `seed-addr-${customer.id}` },
    create: {
      id: `seed-addr-${customer.id}`,
      orgId: org.id,
      customerProfileId: customer.id,
      line1: '123 Đường Nguyễn Văn Cừ',
      ward: 'Phường Cầu Kho',
      district: 'Quận 1',
      city: 'TP. Hồ Chí Minh',
      isDefault: true,
    },
    update: {},
  });

  // Two helpers: one ACTIVE with cleared KYC and bg check; one PENDING_REVIEW.
  // trustScore is kept consistent with the additive trust-engine breakdown
  // surfaced on the profile page: KYC 30 + LLTP 25 + certs (5×n, cap 15) +
  // tenure (0.5×months, cap 15). Cô Linh: 30+25+10+13 = 78.
  const seedHelpers = [
    {
      email: 'thuy.linh@example.vn',
      name: 'Cô Linh',
      bio: 'Hơn 5 năm chăm trẻ sơ sinh tại các gia đình ở Quận 1, Quận 3. Nấu ăn dặm theo thực đơn của mẹ, kiên nhẫn và sạch sẽ.',
      skills: ['INFANT_CARE', 'COOKING_VN'],
      languages: ['vi'],
      status: 'ACTIVE' as const,
      trust: 78,
      tenureMonths: 26,
      ratingAvg: 5,
      ratingCount: 1,
    },
    {
      email: 'anh.tu@example.vn',
      name: 'Cô Tú',
      bio: 'Ứng viên mới, đang hoàn tất xác thực eKYC và lý lịch tư pháp.',
      skills: ['ELDER_CARE', 'CLEANING'],
      languages: ['vi'],
      status: 'PENDING_REVIEW' as const,
      trust: 5,
      tenureMonths: 10,
      ratingAvg: 0,
      ratingCount: 0,
    },
  ];

  const helperByEmail: Record<string, { userId: string; profileId: string }> = {};
  for (const h of seedHelpers) {
    const u = await prisma.user.upsert({
      where: { orgId_email: { orgId: org.id, email: h.email } },
      create: {
        orgId: org.id,
        email: h.email,
        passwordHash,
        fullName: h.name,
        role: 'HELPER',
      },
      update: { fullName: h.name },
    });
    const profileData = {
      skills: h.skills,
      languages: h.languages,
      status: h.status,
      trustScore: h.trust,
      hourlyRateVnd: 65_000,
      yearsExperience: 5,
      bio: h.bio,
      tenureMonths: h.tenureMonths,
      ratingAvg: h.ratingAvg,
      ratingCount: h.ratingCount,
    };
    const profile = await prisma.helperProfile.upsert({
      where: { userId: u.id },
      create: { userId: u.id, ...profileData },
      update: profileData,
    });
    helperByEmail[h.email] = { userId: u.id, profileId: profile.id };
  }

  const linh = helperByEmail['thuy.linh@example.vn'];
  const tu = helperByEmail['anh.tu@example.vn'];
  const now = new Date();

  // ─── Trust artifacts ────────────────────────────────────────────────
  // Cô Linh: eKYC passed + lý-lịch-tư-pháp cleared (institutional trust story).
  await prisma.kycRecord.upsert({
    where: { helperProfileId: linh.profileId },
    create: {
      helperProfileId: linh.profileId,
      provider: 'MOCK',
      idType: 'CCCD',
      idNumberHash: 'sha256:seed-linh-cccd',
      status: 'PASSED',
      livenessScore: 0.97,
      verifiedAt: new Date(),
    },
    update: {},
  });
  await prisma.backgroundCheck.upsert({
    where: { helperProfileId: linh.profileId },
    create: {
      helperProfileId: linh.profileId,
      provider: 'MOCK',
      lyLichTuPhapType: 'NO_2',
      status: 'CLEAR',
      completedAt: new Date(),
    },
    update: {},
  });
  // Cô Tú: KYC still pending → shows up on the ops dashboard.
  await prisma.kycRecord.upsert({
    where: { helperProfileId: tu.profileId },
    create: {
      helperProfileId: tu.profileId,
      provider: 'MOCK',
      idType: 'CCCD',
      idNumberHash: 'sha256:seed-tu-cccd',
      status: 'PENDING',
      livenessScore: 0.91,
    },
    update: {},
  });

  // Cô Linh: two verified training certificates (each +5 trust, see breakdown).
  const linhCerts = [
    { type: 'INFANT_CARE' as const, issuer: 'Bonded Care Academy', certificateNo: 'BC-INF-0001' },
    { type: 'FIRST_AID' as const, issuer: 'Hội Chữ thập đỏ Việt Nam', certificateNo: 'BC-FA-0001' },
  ];
  for (const c of linhCerts) {
    await prisma.certification.upsert({
      where: {
        helperProfileId_type_certificateNo: {
          helperProfileId: linh.profileId,
          type: c.type,
          certificateNo: c.certificateNo,
        },
      },
      create: {
        helperProfileId: linh.profileId,
        type: c.type,
        issuer: c.issuer,
        certificateNo: c.certificateNo,
        issuedAt: new Date(now.getFullYear() - 1, 0, 15),
        expiresAt: new Date(now.getFullYear() + 1, 0, 15),
        status: 'ACTIVE',
      },
      update: {},
    });
  }

  // ─── Bookings ───────────────────────────────────────────────────────
  const addressId = `seed-addr-${customer.id}`;

  // One COMPLETED booking earlier this month → contributes to monthly GMV.
  const completedStart = new Date(now.getFullYear(), now.getMonth(), 3, 8, 0, 0);
  await prisma.booking.upsert({
    where: { id: 'seed-booking-completed' },
    create: {
      id: 'seed-booking-completed',
      orgId: org.id,
      customerProfileId: customer.id,
      helperProfileId: linh.profileId,
      serviceType: 'NANNY_HOURLY',
      startAt: completedStart,
      endAt: new Date(now.getFullYear(), now.getMonth(), 3, 12, 0, 0),
      addressId,
      status: 'COMPLETED',
      totalPriceVnd: 2_400_000,
      completedAt: new Date(now.getFullYear(), now.getMonth(), 3, 12, 5, 0),
      notesFromCustomer: 'Bé 8 tháng, cần người quen chăm buổi sáng.',
    },
    update: {},
  });

  // One upcoming CONFIRMED booking → populates the schedule list.
  await prisma.booking.upsert({
    where: { id: 'seed-booking-upcoming' },
    create: {
      id: 'seed-booking-upcoming',
      orgId: org.id,
      customerProfileId: customer.id,
      helperProfileId: linh.profileId,
      serviceType: 'HELPER_LIVE_OUT',
      startAt: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      addressId,
      status: 'CONFIRMED',
      totalPriceVnd: 1_800_000,
      notesFromCustomer: 'Dọn nhà + nấu ăn 3 buổi/tuần.',
    },
    update: {},
  });

  // ─── Review on the completed booking ────────────────────────────────
  await prisma.review.upsert({
    where: { bookingId: 'seed-booking-completed' },
    create: {
      bookingId: 'seed-booking-completed',
      reviewerUserId: customerUser.id,
      revieweeUserId: linh.userId,
      rating: 5,
      comment: 'Cô Linh rất chu đáo, bé quấn cô. Sẽ đặt lại.',
    },
    update: {},
  });

  // ─── An open incident → shows on the ops dashboard ──────────────────
  await prisma.incidentReport.upsert({
    where: { id: 'seed-incident-open' },
    create: {
      id: 'seed-incident-open',
      orgId: org.id,
      bookingId: 'seed-booking-completed',
      reportedByUserId: customerUser.id,
      severity: 'MEDIUM',
      category: 'PROPERTY_DAMAGE',
      description: 'Vỡ một bộ chén sứ trong lúc dọn bếp. Cần xác minh để xử lý bảo hiểm.',
      status: 'OPEN',
    },
    update: { status: 'OPEN', resolvedAt: null, resolutionNote: null },
  });

  // ─── BHXH: Cô Linh enrolled + one contribution this month ───────────
  const linhBhxh = await prisma.bhxhRegistration.upsert({
    where: { helperProfileId: linh.profileId },
    create: {
      helperProfileId: linh.profileId,
      bhxhNumber: '0123456789',
      monthlySalaryVnd: 6_000_000,
      employerEntity: 'PLATFORM',
      status: 'ACTIVE',
    },
    update: { status: 'ACTIVE', monthlySalaryVnd: 6_000_000 },
  });
  // 2025 rates: employee 10.5%, employer 21.5%.
  await prisma.bhxhContribution.upsert({
    where: {
      registrationId_periodYear_periodMonth: {
        registrationId: linhBhxh.id,
        periodYear: now.getFullYear(),
        periodMonth: now.getMonth() + 1,
      },
    },
    create: {
      registrationId: linhBhxh.id,
      periodYear: now.getFullYear(),
      periodMonth: now.getMonth() + 1,
      salaryVnd: 6_000_000,
      employeeContribVnd: 630_000,
      employerContribVnd: 1_290_000,
    },
    update: {},
  });

  // eslint-disable-next-line no-console
  console.log(`Seed complete. Admin user: ${admin.email} / password: changeme-please-1`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
