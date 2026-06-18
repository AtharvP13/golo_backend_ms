import { Module, Global } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventLog, EventLogSchema } from './schemas/audit-log.schema';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogsController } from './audit-logs.controller';
import { AuditLogsKafkaController } from './audit-logs.kafka.controller';
import { AuditLogsInternalController } from './audit-logs.internal.controller';
import { KafkaModule } from '../kafka/kafka.module';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([{ name: EventLog.name, schema: EventLogSchema }]),
    KafkaModule,
  ],
  controllers: [AuditLogsController, AuditLogsKafkaController, AuditLogsInternalController],
  providers: [AuditLogsService],
  exports: [AuditLogsService],
})
export class AuditLogsModule {}
