import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { addMilliseconds } from 'date-fns';
import type { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';
import { PasswordService } from './password.service';
import ms from '../common/utils/ms';
import { sha256 } from '../common/utils/crypto';
import type { LoginDto, RegisterDto } from './dto';

export interface SessionMeta {
  ip: string | null;
  userAgent: string | null;
}

interface AccessPayload {
  sub: string;
  orgId: string;
  role: Role;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
  ) {}

  async registerOrganization(dto: RegisterDto, meta: SessionMeta) {
    const slug = slugify(dto.organizationName);
    const passwordHash = await this.passwords.hash(dto.password);

    const { org, user } = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findFirst({ where: { email: dto.email.toLowerCase() } });
      if (existing) throw new ConflictException('Email already registered');

      const org = await tx.organization.create({
        data: { name: dto.organizationName, slug: await uniqueSlug(tx, slug) },
      });
      const user = await tx.user.create({
        data: {
          orgId: org.id,
          email: dto.email.toLowerCase(),
          passwordHash,
          fullName: dto.fullName,
          phone: dto.phone ?? null,
          role: dto.role ?? 'ADMIN',
        },
      });
      return { org, user };
    });

    return this.issueTokens(user.id, org.id, user.role, user.email, meta);
  }

  async login(dto: LoginDto, meta: SessionMeta) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email.toLowerCase(), deletedAt: null },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await this.passwords.verify(user.passwordHash, dto.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.issueTokens(user.id, user.orgId, user.role, user.email, meta);
  }

  async refresh(refreshToken: string, meta: SessionMeta) {
    const tokenHash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    // Rotate: revoke this one, issue a new pair.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(stored.user.id, stored.user.orgId, stored.user.role, stored.user.email, meta);
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = sha256(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { customerProfile: true, helperProfile: true },
    });
    if (!u) throw new UnauthorizedException('User not found');
    const { passwordHash: _omit, ...safe } = u;
    return safe;
  }

  private async issueTokens(
    userId: string,
    orgId: string,
    role: Role,
    email: string,
    meta: SessionMeta,
  ) {
    const payload: AccessPayload = { sub: userId, orgId, role, email };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshToken = randomBytes(48).toString('base64url');
    const tokenHash = sha256(refreshToken);
    const expiresAt = addMilliseconds(new Date(), ms(env.JWT_REFRESH_TTL));

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: ms(env.JWT_ACCESS_TTL) / 1000,
      user: { id: userId, orgId, role, email },
    };
  }
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || `org-${randomBytes(3).toString('hex')}`
  );
}

async function uniqueSlug(
  tx: { organization: { findUnique: (a: { where: { slug: string } }) => Promise<unknown> } },
  base: string,
): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? base : `${base}-${randomBytes(2).toString('hex')}`;
    const exists = await tx.organization.findUnique({ where: { slug: candidate } });
    if (!exists) return candidate;
  }
  return `${base}-${randomBytes(4).toString('hex')}`;
}
