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
  const seedHelpers = [
    { email: 'thuy.linh@example.vn', name: 'Cô Linh', skills: ['INFANT_CARE', 'COOKING_VN'], status: 'ACTIVE' as const, trust: 78 },
    { email: 'anh.tu@example.vn', name: 'Cô Tú', skills: ['ELDER_CARE', 'CLEANING'], status: 'PENDING_REVIEW' as const, trust: 25 },
  ];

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
      update: {},
    });
    await prisma.helperProfile.upsert({
      where: { userId: u.id },
      create: {
        userId: u.id,
        skills: h.skills,
        languages: ['vi'],
        status: h.status,
        trustScore: h.trust,
        hourlyRateVnd: 65_000,
        yearsExperience: 5,
      },
      update: {},
    });
  }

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
