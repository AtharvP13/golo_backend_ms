import { Controller, Logger } from '@nestjs/common';
import { KafkaService } from './kafka.service';

@Controller()
export class KafkaController {
  private readonly logger = new Logger(KafkaController.name);
  constructor(private readonly kafkaService: KafkaService) {}
}
