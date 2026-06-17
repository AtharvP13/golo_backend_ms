import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Review, ReviewSchema } from './schemas/review.schema';
import { ReviewsKafkaController } from './reviews.kafka.controller';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { KafkaModule } from './kafka/kafka.module';
import { RedisModule } from './common/services/redis.module';
import { InternalHttpModule } from './common/services/internal-http.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/nexa_db',
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      }),
      inject: [ConfigService],
    }),
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
    ]),
    KafkaModule,
    RedisModule,
    InternalHttpModule,
  ],
  controllers: [ReviewsController, ReviewsKafkaController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
