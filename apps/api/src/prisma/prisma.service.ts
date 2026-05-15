import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../config/env';

/**
 * Models for which we apply a soft-delete filter — reads automatically scoped to
 * `deletedAt: null` unless the caller passes `deletedAt: { not: null }` or similar.
 */
const SOFT_DELETE_MODELS = new Set<string>([
  'Organization',
  'User',
  'TrainingCourse',
]);

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
      datasources: { db: { url: env.DATABASE_URL } },
    });

    // Soft-delete middleware. Applies a `deletedAt: null` predicate to find/findFirst/findMany
    // and rewrites delete() / deleteMany() into update() with deletedAt = now().
    this.$use(async (params, next) => {
      if (!params.model || !SOFT_DELETE_MODELS.has(params.model)) return next(params);

      if (params.action === 'findUnique' || params.action === 'findFirst') {
        params.action = 'findFirst';
        params.args = applyDeletedAtFilter(params.args);
      } else if (params.action === 'findMany') {
        params.args = applyDeletedAtFilter(params.args);
      } else if (params.action === 'delete') {
        params.action = 'update';
        params.args.data = { ...(params.args.data ?? {}), deletedAt: new Date() };
      } else if (params.action === 'deleteMany') {
        params.action = 'updateMany';
        params.args.data = { ...(params.args.data ?? {}), deletedAt: new Date() };
      }
      return next(params);
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

function applyDeletedAtFilter(args: Prisma.MiddlewareParams['args']): Prisma.MiddlewareParams['args'] {
  const next = { ...(args ?? {}) };
  next.where = next.where ?? {};
  if (next.where.deletedAt === undefined) {
    next.where.deletedAt = null;
  }
  return next;
}
