import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KafkaModule } from '../kafka/kafka.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentsKafkaController } from './payments-kafka.controller';
import { Payment, PaymentSchema } from './schemas/payment.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Payment.name, schema: PaymentSchema }]),
    KafkaModule,
  ],
  controllers: [PaymentsController, PaymentsKafkaController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
