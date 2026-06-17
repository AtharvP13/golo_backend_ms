import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import { AsyncLocalStorage } from 'async_hooks';

export const correlationStore = new AsyncLocalStorage<string>();

@Injectable()
export class InternalHttpService {
  private readonly logger = new Logger(InternalHttpService.name);

  async request<T>(url: string, options: any = {}, maxRetries = 3): Promise<T> {
    let attempt = 0;
    
    // Automatically propagate correlation ID from AsyncLocalStorage, or fallback to generate
    const storeCorrelationId = correlationStore.getStore();
    const correlationId = options.headers?.['x-correlation-id'] || storeCorrelationId || crypto.randomUUID();
    const headers = { ...options.headers, 'x-correlation-id': correlationId };
    
    while (attempt < maxRetries) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(url, {
          ...options,
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        return data as T;
      } catch (error: any) {
        attempt++;
        this.logger.warn(`Internal request failed (attempt ${attempt}/${maxRetries}): ${url} [CorrID: ${correlationId}] - ${error.message}`);
        
        if (attempt >= maxRetries) {
          this.logger.error(`Max retries reached for ${url} [CorrID: ${correlationId}]`);
          throw new InternalServerErrorException(`Failed to communicate with internal service after ${maxRetries} attempts`);
        }
        
        const backoffMs = [200, 500, 1000][attempt - 1] || 1000;
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
    throw new InternalServerErrorException('Unknown error during internal request');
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
