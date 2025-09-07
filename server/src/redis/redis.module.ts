import { Module, Global } from '@nestjs/common';
import Redis from 'ioredis';
import { RedisRealtimeService } from './redis-realtime.service';

const redisProvider = {
  provide: 'REDIS_CLIENT',
  useFactory: () => {
    return new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
  },
};

@Global()
@Module({
  providers: [redisProvider, RedisRealtimeService],
  exports: ['REDIS_CLIENT', RedisRealtimeService],
})
export class RedisModule {}
