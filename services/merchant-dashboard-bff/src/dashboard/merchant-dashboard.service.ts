import { Injectable, Logger } from '@nestjs/common';
import { InternalHttpService } from '../common/services/internal-http.service';
import { RedisService } from '../common/services/redis.service';

@Injectable()
export class MerchantDashboardService {
  private readonly logger = new Logger(MerchantDashboardService.name);

  constructor(
    private readonly httpService: InternalHttpService,
    private readonly redisService: RedisService,
  ) {}

  private async fetchInternal<T>(url: string, defaultValue: T): Promise<T> {
    try {
      const result = await this.httpService.get<any>(url);
      return (result && typeof result === 'object' && 'data' in result) ? result.data : (result || defaultValue);
    } catch (err) {
      this.logger.warn(`Failed to fetch ${url}: ${err.message}`);
      return defaultValue;
    }
  }

  async getSummary(merchantId: string) {
    const cacheKey = `merchant:summary:${merchantId}`;
    const cached = await this.redisService.get(cacheKey);
    if (cached) return cached;

    const [orderData, reviewData, adData] = await Promise.all([
      this.fetchInternal(`/api/orders/internal/merchant/${merchantId}/dashboard-stats`, {}),
      this.fetchInternal(`/api/reviews/internal/merchant/${merchantId}/dashboard-stats`, {}),
      this.fetchInternal(`/api/ads/internal/merchant-stats/${merchantId}`, { totalViews: 0, weeklyViews: 0 }),
    ]);

    const result = {
      success: true,
      data: {
        stats: {
          totalOrders: (orderData as any)?.totalOrders || 0,
          revenue: (orderData as any)?.revenue || 0,
          totalReviews: (reviewData as any)?.totalReviews || 0,
          averageRating: (reviewData as any)?.averageRating || 0,
          totalViews: adData?.totalViews || 0,
          weeklyViews: adData?.weeklyViews || 0,
        },
        recentOrders: (orderData as any)?.recentOrders || [],
        latestReviews: (reviewData as any)?.latestReviews || [],
      },
    };

    await this.redisService.set(cacheKey, result, 60);
    return result;
  }

  async getMerchantDeviceBreakdown(merchantId: string) {
    const rows = await this.fetchInternal(`/api/ads/internal/merchant-device-breakdown/${merchantId}`, []);
    
    let mobile = 0, desktop = 0, tablet = 0;
    let total = 0;
    
    for (const row of rows) {
      const platform = String(row._id || '').toLowerCase();
      const count = Number(row.count || 0);
      if (!count) continue;
      if (platform.includes('tablet') || platform.includes('ipad')) tablet += count;
      else if (platform.includes('desktop') || platform.includes('mac') || platform.includes('windows')) desktop += count;
      else mobile += count;
      total += count;
    }

    let normalized = { Mobile: 0, Desktop: 0, Tablet: 0 };
    if (total > 0) {
      normalized = {
        Mobile: Math.round((mobile / total) * 100),
        Desktop: Math.round((desktop / total) * 100),
        Tablet: Math.max(0, 100 - Math.round((mobile / total) * 100) - Math.round((desktop / total) * 100)),
      };
    }

    return { success: true, data: normalized, updatedAt: new Date().toISOString() };
  }

  async getMerchantTopRegions(merchantId: string) {
    const rows = await this.fetchInternal(`/api/ads/internal/merchant-top-regions/${merchantId}`, []);
    const total = rows.reduce((sum: number, row: any) => sum + Number(row.count || 0), 0);
    const regions = rows.map((row: any) => ({
      region: row._id,
      count: Number(row.count || 0),
      percent: total ? Math.round((Number(row.count || 0) / total) * 100) : 0,
    }));
    return { success: true, data: regions, updatedAt: new Date().toISOString() };
  }

  async getMerchantTopProducts(merchantId: string) {
    const data = await this.fetchInternal(`/api/products/internal/merchant/${merchantId}/dashboard-stats`, { products: [] });
    return { success: true, data: data.products || [], updatedAt: new Date().toISOString() };
  }

  async getMerchantEventStats(merchantId: string) {
    const orderData = await this.fetchInternal(`/api/orders/internal/merchant/${merchantId}/dashboard-stats`, { events: {} });
    return {
      success: true,
      data: orderData.events || { totalOrders: 0, totalActive: 0, newSignups: 0, retention: 0 },
      updatedAt: new Date().toISOString(),
    };
  }

  async getMerchantTrend(merchantId: string, period: 'weekly' | 'monthly' = 'weekly') {
    const orderData = await this.fetchInternal(`/api/orders/internal/merchant/${merchantId}/dashboard-stats`, { trendRows: [] });
    
    // Simplistic trend parsing for BFF using returned row counts
    const days = period === 'monthly' ? 30 : 7;
    const labels = [];
    const values = [];
    const now = new Date();
    
    const rowMap = new Map(orderData.trendRows?.map((r: any) => [r._id, r.count]) || []);
    
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      labels.push(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
      values.push(rowMap.get(key) || 0);
    }

    return {
      success: true,
      data: { period, labels, values },
      updatedAt: new Date().toISOString(),
    };
  }

  async getRealtimeAnalytics(merchantId: string) {
    const cacheKey = `merchant:analytics:${merchantId}`;
    const cached = await this.redisService.get(cacheKey);
    if (cached) return cached;

    const [device, regions, products, events, trend, redemptionsRaw] = await Promise.all([
      this.getMerchantDeviceBreakdown(merchantId),
      this.getMerchantTopRegions(merchantId),
      this.getMerchantTopProducts(merchantId),
      this.getMerchantEventStats(merchantId),
      this.getMerchantTrend(merchantId),
      this.fetchInternal(`/api/vouchers/internal/merchant/${merchantId}/redemptions`, { rows: [] }),
    ]);

    const result = {
      success: true,
      data: {
        device: device.data,
        regions: regions.data,
        products: products.data,
        events: events.data,
        trend: trend.data,
        redemptions: { total: redemptionsRaw?.rows?.length || 0, values: [] },
      },
      updatedAt: new Date().toISOString(),
    };

    await this.redisService.set(cacheKey, result, 60);
    return result;
  }

  async getLoyaltyLeaderboard(merchantId: string, limit = 10) {
    const data = await this.fetchInternal(`/api/users/internal/merchant/${merchantId}/loyalty-leaderboard?limit=${limit}`, { users: [] });
    return {
      success: true,
      data: data.users || [],
      updatedAt: new Date().toISOString(),
    };
  }
}
