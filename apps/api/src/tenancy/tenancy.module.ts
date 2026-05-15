import { Global, Module } from '@nestjs/common';
import { TenancyInterceptor } from './tenancy.interceptor';
import { OrgScopeService } from './org-scope.service';

@Global()
@Module({
  providers: [TenancyInterceptor, OrgScopeService],
  exports: [TenancyInterceptor, OrgScopeService],
})
export class TenancyModule {}
