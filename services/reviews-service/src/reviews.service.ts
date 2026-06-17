import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Review, ReviewDocument, ReviewStatus } from './schemas/review.schema';
import { InternalHttpService } from './common/services/internal-http.service';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
    private readonly httpService: InternalHttpService,
  ) {}

  private async findVoucherByIdentifier(voucherId: string) {
    const url = process.env.GATEWAY_URL || 'http://127.0.0.1:3100';
    try {
      return await this.httpService.get<any>(`${url}/api/vouchers/internal/vouchers/${voucherId}`, {
        'x-internal-service': 'reviews-service'
      });
    } catch (err) {
      return null;
    }
  }

  async submitOfferReview(
    userId: string,
    voucherId: string,
    payload: { rating: number; content: string },
  ) {
    const rating = Number(payload?.rating);
    const content = String(payload?.content || '').trim();

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    if (!content) {
      throw new BadRequestException('Feedback is required');
    }

    const voucher = await this.findVoucherByIdentifier(voucherId);

    if (!voucher) {
      throw new NotFoundException('Voucher not found');
    }

    if (String(voucher.userId) !== String(userId)) {
      throw new BadRequestException('You can only review your own redeemed voucher');
    }

    if (voucher.status !== 'REDEEMED' && voucher.status !== 'redeemed') {
      throw new BadRequestException('Only redeemed vouchers can be reviewed');
    }

    let review = await this.reviewModel.findOne({ voucherId: new Types.ObjectId(voucher.id) });

    if (!review) {
      review = new this.reviewModel({
        merchantId: new Types.ObjectId(voucher.merchantId),
        offerId: new Types.ObjectId(voucher.offerId),
        voucherId: new Types.ObjectId(voucher.id),
        userId: new Types.ObjectId(voucher.userId),
        rating,
        content,
        status: ReviewStatus.APPROVED,
      });
    } else {
      review.rating = rating;
      review.content = content;
      review.status = ReviewStatus.APPROVED;
    }

    await review.save();

    return {
      success: true,
      message: 'Review submitted successfully',
      data: {
        _id: String(review._id),
        voucherId: String(voucher.id),
        offerId: String(voucher.offerId),
        rating: review.rating,
        content: review.content,
        status: review.status,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
      },
    };
  }

  async getOfferReviews(offerId: string, page = 1, limit = 10) {
    if (!Types.ObjectId.isValid(offerId)) {
      throw new NotFoundException('Offer not found');
    }

    const skip = (page - 1) * limit;
    const query = {
      offerId: new Types.ObjectId(offerId),
      status: ReviewStatus.APPROVED,
    };

    const [reviews, total, averageAgg, breakdownAgg] = await Promise.all([
      this.reviewModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      this.reviewModel.countDocuments(query),
      this.reviewModel.aggregate([
        { $match: query },
        { $group: { _id: null, averageRating: { $avg: '$rating' } } },
      ]),
      this.reviewModel.aggregate([
        { $match: query },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    const userIds = reviews.map((r) => r.userId).filter(Boolean);
    const users = await this.fetchBulkProfiles(userIds.map(String));
    const userMap = new Map(users.map((u: any) => [String(u._id), u]));

    const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    breakdownAgg.forEach((row: any) => {
      const key = Number(row?._id);
      if (breakdown[key] !== undefined) {
        breakdown[key] = row.count;
      }
    });

    return {
      success: true,
      data: {
        reviews: reviews.map((r: any) => {
          const user = userMap.get(String(r.userId));
          return {
            _id: String(r._id),
            rating: r.rating,
            content: r.content,
            createdAt: r.createdAt,
            userName: user?.name || 'Customer',
            userEmail: user?.email || 'N/A',
          };
        }),
        stats: {
          totalReviews: total,
          averageRating: Number((averageAgg?.[0]?.averageRating || 0).toFixed(1)),
          breakdown,
        },
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getMerchantReviews(merchantId: string, page = 1, limit = 20, status?: string, search?: string) {
    const query: any = { merchantId: new Types.ObjectId(merchantId) };
    if (status && status !== 'all') {
      query.status = status;
    }

    if (search?.trim()) {
      query.content = { $regex: search.trim(), $options: 'i' };
    }

    const skip = (page - 1) * limit;
    const [reviews, total] = await Promise.all([
      this.reviewModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      this.reviewModel.countDocuments(query),
    ]);

    const userIds = reviews.map((r) => r.userId).filter(Boolean);
    const users = await this.fetchBulkProfiles(userIds.map(String));
    const userMap = new Map(users.map((u: any) => [String(u._id), u]));

    return {
      success: true,
      data: reviews.map((r: any) => {
        const user = userMap.get(String(r.userId));
        return {
          _id: String(r._id),
          rating: r.rating,
          content: r.content,
          status: r.status,
          tags: r.tags || [],
          createdAt: r.createdAt,
          userName: user?.name || 'Unknown User',
          userEmail: user?.email || 'N/A',
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getMerchantReviewStats(merchantId: string) {
    const mId = new Types.ObjectId(merchantId);

    const [totalReviews, pendingModeration, flaggedReviews, averageAgg] = await Promise.all([
      this.reviewModel.countDocuments({ merchantId: mId }),
      this.reviewModel.countDocuments({ merchantId: mId, status: ReviewStatus.PENDING }),
      this.reviewModel.countDocuments({ merchantId: mId, status: ReviewStatus.FLAGGED }),
      this.reviewModel.aggregate([
        { $match: { merchantId: mId } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } },
      ]),
    ]);

    return {
      success: true,
      data: {
        totalReviews,
        pendingModeration,
        flaggedReviews,
        averageRating: Number((averageAgg?.[0]?.avgRating || 0).toFixed(2)),
      },
    };
  }

  async updateReviewStatus(merchantId: string, reviewId: string, status: ReviewStatus) {
    if (!Object.values(ReviewStatus).includes(status)) {
      throw new BadRequestException('Invalid review status');
    }

    const review = await this.reviewModel.findOne({
      _id: new Types.ObjectId(reviewId),
      merchantId: new Types.ObjectId(merchantId),
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    review.status = status;
    await review.save();

    return {
      success: true,
      message: 'Review status updated',
      data: {
        _id: String(review._id),
        status: review.status,
      },
    };
  }

  // ==================== INTERNAL HTTP HELPERS ====================

  private async fetchBulkProfiles(userIds: string[]): Promise<any[]> {
    if (!userIds || !userIds.length) return [];
    const baseUrl = process.env.USERS_SERVICE_URL || 'http://127.0.0.1:3103';
    try {
      return await new Promise((resolve, reject) => {
        const http = require('http');
        const data = JSON.stringify({ userIds });
        const req = http.request(`${baseUrl}/api/users/internal/profiles/bulk`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data),
            'x-internal-service': 'reviews-service' 
          }
        }, (res: any) => {
          let body = '';
          res.on('data', (c: any) => body += c);
          res.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              resolve(Array.isArray(parsed) ? parsed : (parsed.data || []));
            } catch (e) {
              resolve([]);
            }
          });
        });
        req.on('error', () => resolve([]));
        req.write(data);
        req.end();
      });
    } catch (err) {
      return [];
    }
  }
}

