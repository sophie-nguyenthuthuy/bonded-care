import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthUser } from '../common/decorators/current-user.decorator';

/**
 * Stamps every request with the authenticated org id. Services should read this
 * via @CurrentUser() and pass orgId into every Prisma `where` clause to enforce
 * row-level tenant isolation. This is enforcement-by-discipline, backed by tests.
 */
@Injectable()
export class TenancyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const user: AuthUser | undefined = req.user;
    if (user) {
      req.orgId = user.orgId;
    }
    return next.handle();
  }
}
