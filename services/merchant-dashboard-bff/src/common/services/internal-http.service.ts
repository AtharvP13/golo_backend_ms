import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import { AsyncLocalStorage } from 'async_hooks';
import CircuitBreaker from 'opossum';

export const correlationStore = new AsyncLocalStorage<string>();

@Injectable()
export class InternalHttpService {
  private readonly logger = new Logger(InternalHttpService.name);
  private breakers = new Map<string, CircuitBreaker>();

  private getBreaker(url: string): CircuitBreaker {
    try {
      const parsedUrl = new URL(url);
      const host = parsedUrl.host;
      if (!this.breakers.has(host)) {
        const breaker = new CircuitBreaker(this.executeFetch.bind(this), {
          timeout: 3000, // 3 seconds timeout
          errorThresholdPercentage: 50, // 50% failure trips breaker
          resetTimeout: 10000, // wait 10s before trying again
        });
        
        breaker.fallback(() => {
          throw new InternalServerErrorException(`Circuit breaker open for host: ${host}`);
        });

        breaker.on('open', () => this.logger.warn(`Circuit Breaker OPEN for host: ${host}`));
        breaker.on('halfOpen', () => this.logger.log(`Circuit Breaker HALF_OPEN for host: ${host}`));
        breaker.on('close', () => this.logger.log(`Circuit Breaker CLOSED for host: ${host}`));
        
        this.breakers.set(host, breaker);
      }
      return this.breakers.get(host)!;
    } catch (e) {
      // Fallback if URL parsing fails
      if (!this.breakers.has('default')) {
        const breaker = new CircuitBreaker(this.executeFetch.bind(this), {
          timeout: 3000,
          errorThresholdPercentage: 50,
          resetTimeout: 10000,
        });
        this.breakers.set('default', breaker);
      }
      return this.breakers.get('default')!;
    }
  }

  private async executeFetch(url: string, options: any, correlationId: string): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async request<T>(url: string, options: any = {}, maxRetries = 1): Promise<T> {
    const storeCorrelationId = correlationStore.getStore();
    const correlationId = options.headers?.['x-correlation-id'] || storeCorrelationId || crypto.randomUUID();
    const headers = { ...options.headers, 'x-correlation-id': correlationId };
    
    const breaker = this.getBreaker(url);

    try {
      // Opossum doesn't inherently support automatic retries out of the box in the same way,
      // but it will track failures. We pass the args to the breaker.fire()
      const data = await breaker.fire(url, { ...options, headers }, correlationId);
      return data as T;
    } catch (error: any) {
      this.logger.error(`Internal request failed: ${url} [CorrID: ${correlationId}] - ${error.message}`);
      throw error;
    }
  }

  async get<T>(url: string, headers: any = {}): Promise<T> {
    return this.request<T>(url, { method: 'GET', headers });
  }

  async post<T>(url: string, body: any, headers: any = {}): Promise<T> {
    return this.request<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  }
}

