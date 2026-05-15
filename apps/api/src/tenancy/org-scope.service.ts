import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Centralised helpers for asserting tenant ownership. Services that load a row
 * directly by PK should use these helpers to assert it belongs to the caller's org.
 */
@Injectable()
export class OrgScopeService {
  /** Throws if the row's orgId doesn't match the actor's orgId. */
  assertSameOrg<T extends { orgId: string }>(row: T | null | undefined, actorOrgId: string): T {
    if (!row) throw new ForbiddenException('Resource not found in this organization');
    if (row.orgId !== actorOrgId) {
      throw new ForbiddenException('Cross-tenant access denied');
    }
    return row;
  }

  /** Returns the canonical `where` fragment for tenant-scoped queries. */
  whereOrg(orgId: string): { orgId: string } {
    return { orgId };
  }
}
