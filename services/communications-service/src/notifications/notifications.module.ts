import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsKafkaController } from './notifications.kafka.controller';
import { KafkaModule } from '../kafka/kafka.module';

@Module({
  imports: [KafkaModule],
  controllers: [NotificationsKafkaController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
