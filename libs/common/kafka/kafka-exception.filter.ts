import { Catch, RpcExceptionFilter, ArgumentsHost, Logger } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { KafkaContext } from '@nestjs/microservices';
import { ClientKafka } from '@nestjs/microservices';

@Catch()
export class KafkaExceptionFilter implements RpcExceptionFilter<Error> {
  private readonly logger = new Logger(KafkaExceptionFilter.name);

  constructor(private readonly kafkaClient: ClientKafka) {}

  catch(exception: Error, host: ArgumentsHost): Observable<any> {
    const rpcCtx = host.switchToRpc();
    const data = rpcCtx.getData();
    const context = rpcCtx.getContext<KafkaContext>();

    const topic = context.getTopic();
    this.logger.error(`Exception in Kafka handler for topic ${topic}: ${exception.message}`, exception.stack);

    // If it's a Kafka context, emit to DLQ
    if (topic && this.kafkaClient) {
      const dlqTopic = `${topic}.DLQ`;
      this.logger.warn(`Routing failed message to DLQ: ${dlqTopic}`);
      
      const payload = {
        originalMessage: data,
        error: exception.message,
        stack: exception.stack,
        timestamp: new Date().toISOString()
      };

      try {
        this.kafkaClient.emit(dlqTopic, payload);
      } catch (err) {
        this.logger.error(`Failed to route to DLQ: ${err.message}`);
      }
    }

    return throwError(() => exception);
  }
}
