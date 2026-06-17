import { All, Controller, Get, Logger, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import * as http from 'node:http';
import * as https from 'node:https';
import { randomUUID } from 'node:crypto';
import { gatewayRoutes } from './routes.config';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

@Controller()
export class GatewayController {
  private readonly logger = new Logger(GatewayController.name);
  private readonly targetBaseUrl = process.env.MONOLITH_TARGET_URL || 'http://127.0.0.1:3000';

  @Get('health')
  async health(@Req() req: Request) {
    const requestId = this.getRequestId(req);
    const targetUrl = `${this.targetBaseUrl.replace(/\/+$/, '')}/health`;

    // Only testing monolith in this simplified health check, since we have 14+ services.
    // In production, we'd use a more robust parallel health check strategy or a service mesh.
    const upstream = await this.fetchJson(targetUrl).catch((error) => ({ ok: false, error: error.message }));

    try {
      const monolithStatus = upstream.ok ? 'ok' : 'unreachable';
      this.logger.log(`Health check requestId=${requestId} monolith=${monolithStatus}`);

      return {
        status: 'ok',
        gateway: 'ok',
        monolith: monolithStatus,
        target: this.targetBaseUrl,
        requestId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown gateway health error';
      return { status: 'ok', gateway: 'ok', error: message };
    }
  }

  @All('*')
  proxy(@Req() req: Request, @Res() res: Response) {
    const rawUrl = req.originalUrl || req.url || '/';
    const requestId = this.getRequestId(req);
    const path = rawUrl.split('?')[0].replace(/\/+$/, '') || '/';

    let targetBaseUrl = this.targetBaseUrl;
    let forwardedPath = rawUrl;
    let isExtractedServiceTarget = false;

    // Find first matching route
    const matchingRoute = gatewayRoutes.find(r => path.startsWith(r.prefix));

    if (matchingRoute) {
      // Special logic for Auth Pilot rollout override
      if (matchingRoute.prefix === '/api/auth') {
        const authSource = process.env.AUTH_SOURCE || 'monolith';
        if (authSource === 'service') {
          targetBaseUrl = matchingRoute.target;
          forwardedPath = rawUrl;
          isExtractedServiceTarget = true;
        } else {
          targetBaseUrl = this.targetBaseUrl;
          forwardedPath = rawUrl.replace(/^\/api\/auth/, '/users');
          isExtractedServiceTarget = false;
        }
      } else {
        targetBaseUrl = matchingRoute.target;
        forwardedPath = rawUrl;
        isExtractedServiceTarget = matchingRoute.extracted;
      }
    } else {
      // Fallback to monolith
      targetBaseUrl = this.targetBaseUrl;
      forwardedPath = rawUrl.startsWith('/api/') ? rawUrl.slice('/api'.length) || '/' : rawUrl;
      isExtractedServiceTarget = false;
    }

    const target = new URL(forwardedPath, targetBaseUrl);

    const requestHeaders = {
      ...req.headers,
      host: target.host,
      'x-request-id': requestId,
      'x-correlation-id': req.headers['x-correlation-id'] || requestId,
      'x-forwarded-for': (req.headers['x-forwarded-for'] as string) || req.ip || 'gateway',
      'x-gateway': 'platform-gateway',
    };

    const transport = target.protocol === 'https:' ? https : http;
    const proxyRequest = transport.request(
      {
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: req.method,
        headers: requestHeaders,
      },
      (proxyResponse) => {
        res.setHeader('x-request-id', requestId);
        res.status(proxyResponse.statusCode || 502);
        Object.entries(proxyResponse.headers).forEach(([key, value]) => {
          if (value !== undefined) {
            res.setHeader(key, Array.isArray(value) ? value.join(',') : value);
          }
        });
        proxyResponse.pipe(res);
      },
    );

    proxyRequest.on('error', (error) => {
      this.logger.error(`Proxy error requestId=${requestId}: ${error.message}`);
      const statusCode = isExtractedServiceTarget ? 503 : 502;
      res.status(statusCode).json({
        statusCode,
        message: 'Upstream service is temporarily unavailable',
        error: error.message,
      });
    });

    req.pipe(proxyRequest);
  }

  private getRequestId(req: Request): string {
    return (req.headers['x-request-id'] as string) || randomUUID();
  }

  private fetchJson(url: string): Promise<{ ok: boolean; statusCode?: number }> {
    return new Promise((resolve, reject) => {
      const transport = url.startsWith('https:') ? https : http;
      const request = transport.get(url, (response) => {
        response.resume();
        resolve({
          ok: response.statusCode !== undefined && response.statusCode < 500,
          statusCode: response.statusCode,
        });
      });
      request.on('error', reject);
    });
  }
}
