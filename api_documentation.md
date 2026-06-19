# GOLO Backend API Documentation

All endpoints are prefixed with the base URL: `https://atharvp13-golo-backend.hf.space`

## ads-service (/ads)
- **GET** `/ads/reports/stats` *(Method: getListingReportStats)*
- **GET** `/ads` *(Method: getAllAds)*
- **GET** `/ads/search` *(Method: searchAds)*
- **GET** `/ads/nearby` *(Method: getNearbyAds)*
- **GET** `/ads/category/:category` *(Method: getAdsByCategory)*
- **GET** `/ads/promoted/all` *(Method: getPromotedAds)*
- **GET** `/ads/stats/overview` *(Method: getAdsStatistics)*
- **GET** `/ads/stats/category-management` *(Method: getCategoryManagementStats)*
- **GET** `/ads/health/status` *(Method: Unknown method)*
- **POST** `/ads` *(Method: createAd)*
- **POST** `/ads/async` *(Method: createAdAsync)*
- **GET** `/ads/analytics/my` *(Method: getMyAnalytics)*
- **GET** `/ads/user/me` *(Method: getMyAds)*
- **GET** `/ads/user/:userId` *(Method: getAdsByUser)*
- **PUT** `/ads/:adId` *(Method: updateAd)*
- **PUT** `/ads/:adId/async` *(Method: updateAdAsync)*
- **DELETE** `/ads/:adId` *(Method: deleteAd)*
- **DELETE** `/ads/:adId/async` *(Method: deleteAdAsync)*
- **POST** `/ads/:adId/promote` *(Method: promoteAd)*
- **DELETE** `/ads/admin/:adId` *(Method: adminDeleteAd)*
- **PUT** `/ads/admin/:adId` *(Method: adminUpdateAd)*
- **POST** `/ads/admin/resync-views` *(Method: resyncViewCounts)*
- **POST** `/ads/admin/cleanup-expired` *(Method: cleanupExpiredAds)*
- **GET** `/ads/admin/all` *(Method: adminGetAllAds)*
- **GET** `/ads/home/featured` *(Method: getFeaturedDeals)*
- **GET** `/ads/home/trending` *(Method: getTrendingSearches)*
- **GET** `/ads/home/recommended` *(Method: getRecommendedDeals)*
- **GET** `/ads/home/popular-places` *(Method: getPopularPlaces)*
- **GET** `/ads/ad-details/:adId` *(Method: getAdDetails)*
- **POST** `/ads/:adId/click` *(Method: trackClick)*
- **GET** `/ads/wishlist-count/:adId` *(Method: getAdWishlistCount)*
- **GET** `/ads/reports` *(Method: getAllReports)*
- **GET** `/ads/reports/:adId` *(Method: getAdReports)*
- **GET** `/ads/reports/merchant/my` *(Method: getMerchantReports)*
- **GET** `/ads/reports/report/:reportId` *(Method: getReportByReportId)*
- **GET** `/ads/:adId` *(Method: getAdById)*
- **POST** `/ads/:adId/report` *(Method: submitReport)*
- **PUT** `/ads/reports/:reportId/status` *(Method: updateReportStatus)*
- **PUT** `/ads/reports/:reportId/merchant-status` *(Method: updateMerchantReportStatus)*
- **POST** `/ads/admin/:adId/review` *(Method: reviewAd)*
- **POST** `/ads/admin/resync-reports` *(Method: resyncReportCounts)*

## ads-service (/api/ads/internal)
- **GET** `/api/ads/internal/merchant-stats/:merchantId` *(Method: getMerchantStats)*
- **GET** `/api/ads/internal/merchant-device-breakdown/:merchantId` *(Method: getMerchantDeviceBreakdown)*
- **GET** `/api/ads/internal/merchant-top-regions/:merchantId` *(Method: getMerchantTopRegions)*

## ads-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## audit-logs-service (/admin/logs)
- **GET** `/admin/logs` *(Method: getLogs)*

## audit-logs-service (/internal/audit-logs)
- **GET** `/internal/audit-logs` *(Method: getLogs)*

## audit-logs-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## catalog-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## catalog-service (/merchant/products)
- **GET** `/merchant/products/public/:merchantId` *(Method: listPublic)*
- **GET** `/merchant/products/public/item/:productId` *(Method: getOnePublic)*
- **POST** `/merchant/products` *(Method: create)*
- **GET** `/merchant/products` *(Method: list)*
- **GET** `/merchant/products/:productId` *(Method: getOne)*
- **PUT** `/merchant/products/:productId` *(Method: updateOne)*
- **DELETE** `/merchant/products/:productId` *(Method: deleteOne)*
- **GET** `/merchant/products/internal/merchant-products/:id` *(Method: internalGetMerchantProductById)*
- **POST** `/merchant/products/internal/merchant-products/bulk` *(Method: internalGetMerchantProductsBulk)*
- **GET** `/merchant/products/internal/merchant-products/merchant/:merchantId` *(Method: internalGetProductsByMerchant)*
- **POST** `/merchant/products/internal/inventory/adjust` *(Method: internalInventoryAdjust)*

## catalog-service (/products)
- **POST** `/products` *(Method: createProduct)*
- **GET** `/products/merchant` *(Method: getMerchantProducts)*
- **GET** `/products/merchant/stats` *(Method: getMerchantStats)*
- **GET** `/products/search/:query` *(Method: searchProducts)*
- **GET** `/products/category/:category` *(Method: getProductsByCategory)*
- **GET** `/products/:productId` *(Method: getProduct)*
- **PUT** `/products/:productId` *(Method: updateProduct)*
- **DELETE** `/products/:productId` *(Method: deleteProduct)*
- **GET** `/products/internal/products/:id` *(Method: internalGetProductById)*
- **POST** `/products/internal/products/bulk` *(Method: internalGetProductsBulk)*

## communications-service (/calls)
- **GET** `/calls/history` *(Method: getHistory)*
- **GET** `/calls/:callId` *(Method: getOne)*

## communications-service (/chats)
- **POST** `/chats/start` *(Method: startConversation)*
- **GET** `/chats/conversations` *(Method: listConversations)*
- **GET** `/chats/conversations/:conversationId/messages` *(Method: listMessages)*
- **POST** `/chats/conversations/:conversationId/messages` *(Method: sendMessage)*
- **DELETE** `/chats/conversations/:conversationId` *(Method: deleteConversation)*

## communications-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## gateway (/health)
- **GET** `/health` *(Method: Unknown method)*

## merchant-dashboard-bff (/merchant-dashboard)
- **GET** `/merchant-dashboard/summary` *(Method: getSummary)*
- **GET** `/merchant-dashboard/analytics/device-breakdown` *(Method: getMerchantDeviceBreakdown)*
- **GET** `/merchant-dashboard/analytics/top-regions` *(Method: getMerchantTopRegions)*
- **GET** `/merchant-dashboard/analytics/top-products` *(Method: getMerchantTopProducts)*
- **GET** `/merchant-dashboard/analytics/events` *(Method: getMerchantEvents)*
- **GET** `/merchant-dashboard/analytics/trend` *(Method: getMerchantTrend)*
- **GET** `/merchant-dashboard/analytics/realtime` *(Method: getMerchantRealtimeAnalytics)*
- **GET** `/merchant-dashboard/loyalty-leaderboard` *(Method: getLoyaltyLeaderboard)*

## merchant-dashboard-bff (/health)
- **GET** `/health` *(Method: Unknown method)*

## orders-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## orders-service (/orders)
- **POST** `/orders/internal/create` *(Method: createInternalOrder)*
- **GET** `/orders/merchant` *(Method: getMerchantOrders)*
- **GET** `/orders/merchant/stats` *(Method: getMerchantOrderStats)*
- **PATCH** `/orders/:orderId/status` *(Method: updateOrderStatus)*

## orders-service (/orders/internal)
- **GET** `/orders/internal/:orderId` *(Method: getOrderById)*

## payments-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## payments-service (/payments)
- **GET** `/payments/internal/stats` *(Method: getStats)*
- **GET** `/payments/internal/recent` *(Method: getRecent)*
- **POST** `/payments/internal/seed-test-payment` *(Method: seedTestPayment)*
- **POST** `/payments/create-order` *(Method: createOrder)*
- **POST** `/payments/verify` *(Method: verifyPayment)*
- **POST** `/payments/fail` *(Method: markPaymentFailed)*
- **POST** `/payments/refund` *(Method: refundPayment)*
- **GET** `/payments/my` *(Method: listMyPayments)*
- **GET** `/payments/:paymentId` *(Method: getPaymentById)*
- **POST** `/payments/webhook` *(Method: webhook)*

## promotions-service (/banners)
- **POST** `/banners/promotions/request` *(Method: submitBannerPromotionRequest)*
- **GET** `/banners/promotions/my` *(Method: getMyBannerPromotions)*
- **POST** `/banners/promotions/template/save` *(Method: saveOfferTemplate)*
- **GET** `/banners/promotions/template` *(Method: getOfferTemplate)*
- **DELETE** `/banners/promotions/template` *(Method: clearOfferTemplate)*
- **POST** `/banners/promotions/:requestId/pay` *(Method: payForApprovedBannerPromotion)*
- **PUT** `/banners/promotions/:requestId` *(Method: updateMyBannerPromotion)*
- **DELETE** `/banners/promotions/:requestId` *(Method: deleteMyBannerPromotion)*
- **GET** `/banners/promotions/active` *(Method: getActiveHomepageBanners)*
- **GET** `/banners/promotions/offers/nearby` *(Method: getNearbyOffers)*
- **GET** `/banners/promotions/offers/:offerId` *(Method: getPublicOfferDetails)*
- **GET** `/banners/admin/promotions` *(Method: adminListBannerPromotions)*
- **POST** `/banners/admin/promotions/:requestId/review` *(Method: adminReviewBannerPromotion)*
- **DELETE** `/banners/admin/promotions/:requestId` *(Method: adminDeleteBannerPromotion)*

## promotions-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## promotions-service (/offers)
- **POST** `/offers/request` *(Method: submitOfferRequest)*
- **GET** `/offers/my` *(Method: getMyOffers)*
- **PUT** `/offers/:requestId` *(Method: updateMyOffer)*
- **DELETE** `/offers/:requestId` *(Method: deleteMyOffer)*
- **GET** `/offers/nearby` *(Method: getNearbyOffers)*
- **POST** `/offers/template/save` *(Method: saveOfferTemplate)*
- **GET** `/offers/template` *(Method: getOfferTemplate)*
- **DELETE** `/offers/template` *(Method: clearOfferTemplate)*
- **GET** `/offers/:offerId` *(Method: getPublicOfferDetails)*

## promotions-service (/vouchers)
- **POST** `/vouchers/claim` *(Method: claimOffer)*
- **GET** `/vouchers/my-vouchers` *(Method: getMyVouchers)*
- **GET** `/vouchers/public/:voucherId/status` *(Method: getPublicVoucherStatus)*
- **GET** `/vouchers/:voucherId` *(Method: getVoucherById)*
- **GET** `/vouchers/:voucherId/download-qr` *(Method: downloadVoucherQR)*
- **POST** `/vouchers/:voucherId/share` *(Method: shareVoucher)*
- **POST** `/vouchers/verify-code` *(Method: verifyVoucherByCode)*
- **POST** `/vouchers/:voucherId/verify` *(Method: verifyVoucher)*
- **POST** `/vouchers/:voucherId/redeem` *(Method: redeemVoucher)*
- **POST** `/vouchers/:voucherId/generate-code` *(Method: generateVerificationCode)*
- **GET** `/vouchers/merchant/pending` *(Method: getMerchantPendingRedemptions)*
- **GET** `/vouchers/merchant/history` *(Method: getMerchantRedemptionHistory)*
- **GET** `/vouchers/merchant/offers` *(Method: getMerchantOffers)*
- **GET** `/vouchers/internal/vouchers/:id` *(Method: getInternalVoucher)*

## reports-service (/health)
- **GET** `/health/live` *(Method: Unknown method)*
- **GET** `/health/ready` *(Method: getReadiness)*

## reviews-service (/reviews)
- **GET** `/reviews/offers/:offerId` *(Method: getOfferReviews)*
- **POST** `/reviews/vouchers/:voucherId` *(Method: submitOfferReview)*
- **GET** `/reviews/merchant` *(Method: getMerchantReviews)*
- **GET** `/reviews/merchant/stats` *(Method: getMerchantReviewStats)*
- **PATCH** `/reviews/:reviewId/status` *(Method: updateReviewStatus)*
- **GET** `/reviews/internal/merchant/:merchantId/stats` *(Method: getInternalMerchantReviewStats)*

## users-service (/admin/logs)
- **GET** `/admin/logs` *(Method: getLogs)*

## users-service (/users)
- **POST** `/users/:id/report` *(Method: reportUser)*
- **POST** `/users/admin/users/:id/ban` *(Method: banUser)*
- **POST** `/users/admin/users/:id/unban` *(Method: unbanUser)*
- **POST** `/users/register` *(Method: register)*
- **POST** `/users/login` *(Method: login)*
- **POST** `/users/social-auth` *(Method: socialAuth)*
- **POST** `/users/refresh` *(Method: refreshToken)*
- **GET** `/users/dashboard/stats` *(Method: getDashboardStats)*
- **POST** `/users/logout` *(Method: logout)*
- **GET** `/users/profile` *(Method: getProfile)*
- **GET** `/users/merchant/profile` *(Method: getMerchantProfile)*
- **POST** `/users/pending-location` *(Method: savePendingMerchantLocation)*
- **POST** `/users/pending-location/sync` *(Method: syncPendingMerchantLocation)*
- **PUT** `/users/profile` *(Method: updateProfile)*
- **POST** `/users/send-password-otp` *(Method: sendOTP)*
- **POST** `/users/verify-password-otp` *(Method: verifyOTP)*
- **POST** `/users/change-password-otp` *(Method: changePassword)*
- **POST** `/users/change-password` *(Method: changePasswordDirect)*
- **GET** `/users/wishlist` *(Method: getWishlist)*
- **GET** `/users/wishlist/ids` *(Method: getWishlistIds)*
- **POST** `/users/wishlist/:adId` *(Method: toggleWishlist)*
- **POST** `/users/likes/product` *(Method: likeProduct)*
- **GET** `/users/merchant/liked-products` *(Method: getMerchantLikedProducts)*
- **GET** `/users/notifications` *(Method: getNotifications)*
- **POST** `/users/notifications/:notificationId/read` *(Method: markNotificationRead)*
- **POST** `/users/notifications/read-all` *(Method: markAllNotificationsRead)*
- **DELETE** `/users/notifications` *(Method: deleteAllNotifications)*
- **GET** `/users/admin/users` *(Method: adminGetAllUsers)*
- **DELETE** `/users/admin/users/:id` *(Method: deleteUser)*
- **GET** `/users/internal/profiles/user/:userId` *(Method: internalGetProfile)*
- **POST** `/users/internal/profiles/bulk` *(Method: internalGetBulkProfiles)*
- **GET** `/users/internal/stats` *(Method: internalGetStats)*
- **GET** `/users/internal/recent` *(Method: internalGetRecentUsers)*
- **GET** `/users/:id` *(Method: getUser)*

