import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Observable, tap } from 'rxjs';
import type { AuthUser } from '../decorators/current-user.decorator';
import { AuditLogService } from '../../audit/audit-log.service';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/**
 * Records every mutating request to the AuditLog. Best-effort: if the write
 * fails we log a warning but never block the user's flow.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly audit: AuditLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const method = req.method as string;
    if (!MUTATING_METHODS.has(method)) return next.handle();

    const user: AuthUser | undefined = req.user;
    const route = `${method} ${req.route?.path ?? req.url}`;

    return next.handle().pipe(
      tap((result) => {
        if (!user) return;
        this.audit
          .record({
            orgId: user.orgId,
            actorUserId: user.userId,
            action: route,
            entityType: extractEntityType(req.route?.path ?? req.url),
            entityId: extractEntityId(result, req.params),
            after: scrub(result) as Prisma.InputJsonValue,
            ip: req.ip ?? null,
            userAgent: (req.headers?.['user-agent'] as string | undefined) ?? null,
          })
          .catch((err) => {
            this.logger.warn(`Audit log write failed for ${route}: ${String(err)}`);
          });
      }),
    );
  }
}

function extractEntityType(path: string): string {
  // e.g. "/api/v1/bookings/:id" -> "bookings"
  const parts = path.split('/').filter(Boolean);
  const idx = parts.findIndex((p) => p === 'v1');
  return parts[idx + 1] ?? parts[0] ?? 'unknown';
}

function extractEntityId(result: unknown, params: Record<string, string> | undefined): string {
  if (result && typeof result === 'object' && 'id' in result) {
    return String((result as { id: unknown }).id);
  }
  return params?.id ?? 'unknown';
}

function scrub(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;
  const REDACT = new Set([
    'passwordHash',
    'password',
    'tokenHash',
    'refreshToken',
    'idNumberHash',
    'streamUrlEncrypted',
  ]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACT.has(k) ? '[REDACTED]' : v;
  }
  return out;
}
