import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { GenerateContractDto, SignContractDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('contracts')
@ApiBearerAuth()
@Controller({ path: 'contracts', version: '1' })
export class ContractsController {
  constructor(private readonly svc: ContractsService) {}

  @Post('generate')
  generate(@CurrentUser() user: AuthUser, @Body() dto: GenerateContractDto) {
    return this.svc.generate(user.orgId, dto);
  }

  @Post(':id/sign')
  sign(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SignContractDto) {
    return this.svc.sign(user.orgId, id, dto);
  }

  @Post(':id/terminate')
  terminate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body('reason') reason: string,
  ) {
    return this.svc.terminate(user.orgId, id, reason);
  }
}
