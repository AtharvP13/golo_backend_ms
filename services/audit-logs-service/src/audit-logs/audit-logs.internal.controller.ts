import { Controller, Get, Query } from '@nestjs/common';
import { AuditLogsService } from './audit-logs.service';

/**
 * Internal-only controller for E2E testing and observability tooling.
 * Not protected by auth guards — should only be exposed in dev/test environments.
 * Gated by the `x-internal-service` header check at the infra/gateway level in prod.
 */
@Controller('internal/audit-logs')
export class AuditLogsInternalController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  async getLogs(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '100',
  ) {
    const data = await this.auditLogsService.getAllLogs(parseInt(page), parseInt(limit));
    return {
      success: true,
      data: {
        logs: data.logs,
        total: data.total,
      },
    };
  }
}
