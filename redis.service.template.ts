import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private redisClient: Redis | null = null;
  private enabled: boolean = false;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    // Check if Upstash REST URL is provided
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    const isEnabled = process.env.REDIS_ENABLED === 'true';

    if (!isEnabled) {
      this.logger.warn('Redis caching disabled by configuration');
      this.enabled = false;
      return;
    }

    if (!url || !token) {
      this.logger.error('❌ UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing');
      this.enabled = false;
      return;
    }

    try {
      this.redisClient = new Redis({
        url,
        token,
      });

      // Upstash REST doesn't require explicit connect, but we can ping to verify
      await this.redisClient.ping();
      this.enabled = true;
      this.logger.log(`✅ Upstash Redis connected via REST API`);
    } catch (error: any) {
      this.logger.error(`❌ Upstash Redis connection failed: ${error.message}`);
      this.enabled = false;
      this.redisClient = null;
    }
  }

  async onModuleDestroy() {
    // Upstash REST API is stateless, no explicit disconnect required
    this.redisClient = null;
    this.enabled = false;
  }

  /**
   * Get Redis client instance
   */
  getClient(): Redis | null {
    if (!this.enabled || !this.redisClient) {
      this.logger.warn('Redis not enabled, returning null');
      return null;
    }
    return this.redisClient;
  }

  /**
   * Check if Redis is enabled and connected
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Cache a value with TTL
   */
  async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    if (!this.enabled || !this.redisClient) {
      return false;
    }

    try {
      const ttl = ttlSeconds || Number(this.configService.get('REDIS_CACHE_TTL_DEFAULT')) || 300;
      // @upstash/redis handles JSON serialization automatically for objects
      await this.redisClient.setex(key, ttl, value);
      this.logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`);
      return true;
    } catch (error: any) {
      this.logger.error(`Cache SET failed for ${key}: ${error.message}`);
      return false;
    }
  }

  /**
   * Set key only if it does not exist (NX) with TTL
   * Useful for distributed locks
   */
  async setNx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (!this.enabled || !this.redisClient) {
      return false;
    }

    try {
      const result = await this.redisClient.set(key, value, { nx: true, ex: ttlSeconds });
      return result === 'OK';
    } catch (error: any) {
      this.logger.error(`Cache SETNX failed for ${key}: ${error.message}`);
      return false;
    }
  }

  /**
   * Get a cached value
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.enabled || !this.redisClient) {
      return null;
    }

    try {
      // @upstash/redis parses JSON automatically if it was stored as JSON
      const data = await this.redisClient.get<T>(key);
      if (data === null) {
        this.logger.debug(`Cache MISS: ${key}`);
        return null;
      }
      this.logger.debug(`Cache HIT: ${key}`);
      return data;
    } catch (error: any) {
      this.logger.error(`Cache GET failed for ${key}: ${error.message}`);
      return null;
    }
  }

  /**
   * Delete a cached value
   */
  async del(key: string): Promise<boolean> {
    if (!this.enabled || !this.redisClient) {
      return false;
    }

    try {
      await this.redisClient.del(key);
      this.logger.debug(`Cache DEL: ${key}`);
      return true;
    } catch (error: any) {
      this.logger.error(`Cache DEL failed for ${key}: ${error.message}`);
      return false;
    }
  }

  /**
   * Delete multiple keys by pattern using SCAN
   */
  async deleteByPattern(pattern: string): Promise<number> {
    if (!this.enabled || !this.redisClient) {
      return 0;
    }

    try {
      let deletedCount = 0;
      let cursor = 0;

      do {
        const result = await this.redisClient.scan(cursor, { match: pattern, count: 100 });
        cursor = Number(result[0]);
        const keys = result[1];

        if (keys && keys.length > 0) {
          await this.redisClient.del(...keys);
          deletedCount += keys.length;
        }
      } while (cursor !== 0);

      this.logger.debug(`Cache SCAN-DEL pattern "${pattern}": deleted ${deletedCount} keys`);
      return deletedCount;
    } catch (error: any) {
      this.logger.error(`Cache SCAN-DEL failed for pattern "${pattern}": ${error.message}`);
      return 0;
    }
  }

  /**
   * Increment a counter
   */
  async incr(key: string): Promise<number> {
    if (!this.enabled || !this.redisClient) {
      return 0;
    }

    try {
      const result = await this.redisClient.incr(key);
      this.logger.debug(`Cache INCR: ${key} = ${result}`);
      return result;
    } catch (error: any) {
      this.logger.error(`Cache INCR failed for ${key}: ${error.message}`);
      return 0;
    }
  }

  /**
   * Decrement a counter
   */
  async decr(key: string): Promise<number> {
    if (!this.enabled || !this.redisClient) {
      return 0;
    }

    try {
      const result = await this.redisClient.decr(key);
      this.logger.debug(`Cache DECR: ${key} = ${result}`);
      return result;
    } catch (error: any) {
      this.logger.error(`Cache DECR failed for ${key}: ${error.message}`);
      return 0;
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    if (!this.enabled || !this.redisClient) {
      return false;
    }

    try {
      const result = await this.redisClient.exists(key);
      return result === 1;
    } catch (error: any) {
      this.logger.error(`Cache EXISTS failed for ${key}: ${error.message}`);
      return false;
    }
  }

  /**
   * Set expiration on a key
   */
  async expire(key: string, seconds: number): Promise<boolean> {
    if (!this.enabled || !this.redisClient) {
      return false;
    }

    try {
      const result = await this.redisClient.expire(key, seconds);
      return result === 1;
    } catch (error: any) {
      this.logger.error(`Cache EXPIRE failed for ${key}: ${error.message}`);
      return false;
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{
    connected: boolean;
    latency?: number;
    error?: string;
  }> {
    if (!this.enabled || !this.redisClient) {
      return { connected: false, error: 'Redis not configured' };
    }

    try {
      const start = Date.now();
      await this.redisClient.ping();
      const latency = Date.now() - start;
      return { connected: true, latency };
    } catch (error: any) {
      return { connected: false, error: error.message };
    }
  }
}
