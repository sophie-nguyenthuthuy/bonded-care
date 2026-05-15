import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordService } from '../auth/password.service';
import type { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  list(orgId: string, q: UserQueryDto) {
    const where: Prisma.UserWhereInput = { orgId, deletedAt: null };
    if (q.role) where.role = q.role;
    if (q.q) {
      where.OR = [
        { email: { contains: q.q, mode: 'insensitive' } },
        { fullName: { contains: q.q, mode: 'insensitive' } },
        { phone: { contains: q.q } },
      ];
    }
    return this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
  }

  async get(orgId: string, id: string) {
    const u = await this.prisma.user.findFirst({
      where: { id, orgId, deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    if (!u) throw new NotFoundException('User not found');
    return u;
  }

  async create(orgId: string, dto: CreateUserDto) {
    const passwordHash = await this.passwords.hash(dto.password);
    return this.prisma.user.create({
      data: {
        orgId,
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
        role: dto.role,
        phone: dto.phone ?? null,
      },
      select: { id: true, email: true, fullName: true, role: true, createdAt: true },
    });
  }

  async update(orgId: string, id: string, dto: UpdateUserDto) {
    await this.get(orgId, id);
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: { id: true, email: true, fullName: true, role: true, phone: true },
    });
  }

  async softDelete(orgId: string, id: string) {
    await this.get(orgId, id);
    await this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
    return { id, deletedAt: new Date() };
  }
}
