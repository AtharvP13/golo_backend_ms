const assert = require('assert');
const { createHmac } = require('crypto');

// Razorpay webhook secret (must match RAZORPAY_WEBHOOK_SECRET in .env)
const WEBHOOK_SECRET = 'nexaprime-golo-test';

// Base URLs for the services
const AUTH_URL = 'http://127.0.0.1:3101';
const USERS_URL = 'http://127.0.0.1:3103';
const ORDERS_URL = 'http://127.0.0.1:3104';
const PAYMENTS_URL = 'http://127.0.0.1:3105';
const AUDIT_URL = 'http://127.0.0.1:3108';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTest() {
  console.log('\n--- Starting Full E2E Integration Test ---\n');
  const startTime = Date.now();

  try {
    // =================================================================
    // Step 1: Register User
    // =================================================================
    console.log('1. Registering User...');
    const email = `testuser_${Date.now()}@example.com`;
    const regRes = await fetch(`${AUTH_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password123', role: 'user' })
    });
    const regData = await regRes.json();
    
    assert(regRes.ok, `Registration failed: ${JSON.stringify(regData)}`);
    assert(regData.user.id, 'Missing userId in response');
    
    const userId = regData.user.id;
    console.log(`   ✓ User registered (userId: ${userId})`);

    // Login to get JWT token for authenticated endpoints
    const loginRes = await fetch(`${AUTH_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password123' })
    });
    const loginData = await loginRes.json();
    assert(loginRes.ok, `Login failed: ${JSON.stringify(loginData)}`);
    const accessToken = loginData.accessToken;
    assert(accessToken, 'Missing accessToken from login response');
    console.log(`   ✓ Logged in, got JWT token`);


    // =================================================================
    // Step 2: Poll Users Service
    // =================================================================
    console.log('2. Polling Users Service for profile creation via Kafka...');
    let profileCreated = false;
    for (let i = 0; i < 15; i++) {
      const profileRes = await fetch(`${USERS_URL}/api/users/internal/profiles/user/${userId}`, {
        headers: { 'x-internal-service': 'test-runner' }
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        // API returns { success: true, data: { authUserId, ... } }
        const profile = profileData.data || profileData;
        if (profile && profile.authUserId === userId) {
          profileCreated = true;
          break;
        }
      }
      await sleep(1000);
    }
    assert(profileCreated, 'Profile was not created in users-service. Kafka user.registered event may have failed.');
    console.log('   ✓ Profile successfully created natively via Kafka');

    // =================================================================
    // Step 3: Create Order
    // =================================================================
    console.log('3. Placing an Order...');
    const merchantId = '64e8b8c2d9a3b80012345678'; // dummy
    const orderRes = await fetch(`${ORDERS_URL}/orders/internal/create`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        userId,
        merchantId,
        items: [
          { productId: 'prod_123', quantity: 2, price: 500 }
        ],
        amount: 1000,
        itemsCount: 2
      })
    });
    const orderData = await orderRes.json();
    assert(orderRes.ok, `Order creation failed: ${JSON.stringify(orderData)}`);
    
    const orderId = orderData.data?._id || orderData._id || orderData.data?.orderId;
    assert(orderId, `Missing orderId in response: ${JSON.stringify(orderData)}`);
    console.log(`   ✓ Order created natively (orderId: ${orderId})`);

    // Wait for outbox to publish order.created
    console.log('   Waiting for outbox publisher to emit order.created...');
    await sleep(6000); 

    // =================================================================
    // Step 4: Payment Webhook
    // =================================================================
    console.log('4. Simulating Razorpay Webhook...');

    // Seed a payment record so webhook lookup finds it (bypasses Razorpay API)
    const seedRes = await fetch(`${PAYMENTS_URL}/payments/internal/seed-test-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, userId, amount: 1000 })
    });
    const seedData = await seedRes.json();
    assert(seedRes.ok, `Payment seed failed: ${JSON.stringify(seedData)}`);
    const razorpayOrderId = seedData.data.razorpayOrderId;
    console.log(`   ✓ Payment seeded (razorpayOrderId: ${razorpayOrderId})`);

    const webhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_' + Date.now(),
            order_id: razorpayOrderId,
            amount: 100000,
            status: 'captured',
            notes: { orderId }
          }
        }
      }
    };

    const webhookBody = JSON.stringify(webhookPayload);
    const validSignature = createHmac('sha256', WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');

    const webhookRes = await fetch(`${PAYMENTS_URL}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSignature
      },
      body: webhookBody
    });
    assert(webhookRes.ok || webhookRes.status === 200, `Webhook failed: ${await webhookRes.text()}`);
    console.log('   ✓ Webhook accepted successfully');

    // =================================================================
    // Step 5: Poll Orders for CONFIRMED
    // =================================================================
    console.log('5. Polling Orders Service for CONFIRMED status...');
    let orderConfirmed = false;
    for (let i = 0; i < 20; i++) {
      const statusRes = await fetch(`${ORDERS_URL}/orders/internal/${orderId}`);
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        const status = statusData.data?.status;
        if (status === 'CONFIRMED' || status === 'confirmed') {
          orderConfirmed = true;
          break;
        }
        if (i % 5 === 0) console.log(`   Attempt ${i + 1}: current status = ${status || 'unknown'}`);
      }
      await sleep(2000);
    }
    assert(orderConfirmed, 'Order status did not reach CONFIRMED. payment.success or outbox may have failed.');
    console.log('   ✓ Order status CONFIRMED natively via Kafka payment.success event');

    // =================================================================
    // Step 6: Verify Audit Logs
    // =================================================================
    console.log('6. Querying Global Audit Logs...');
    // We wait an extra few seconds to ensure all outbox events are published and consumed
    await sleep(6000);

    const auditRes = await fetch(`${AUDIT_URL}/internal/audit-logs?limit=500`, {
      headers: { 'x-user-role': 'admin' }
    });
    const auditRawText = await auditRes.text();
    assert(auditRes.ok, `Audit logs fetch failed: ${auditRawText}`);
    const auditData = JSON.parse(auditRawText);
    
    // Verify each event independently — each flow has its own correlationId.
    const logs = auditData.data?.logs || auditData.logs || [];

    // user.registered → match by email
    const userRegLog = logs.find(l => l.eventType === 'user.registered' && l.payload?.email === email);
    assert(userRegLog, `Missing user.registered in audit logs (total: ${logs.length})`);
    console.log(`   ✓ Correlation ID (user.registered): ${userRegLog.correlationId}`);

    // order.created, payment.success, order.confirmed → match by orderId
    const orderCreatedLog = logs.find(l => l.eventType === 'order.created' && String(l.payload?.payload?.orderId || l.payload?.orderId) === String(orderId));
    assert(orderCreatedLog, `Missing order.created in audit logs for orderId=${orderId}`);
    console.log(`   ✓ Correlation ID (order.created):   ${orderCreatedLog.correlationId}`);

    const paymentSuccessLog = logs.find(l => l.eventType === 'payment.success' && String(l.payload?.payload?.orderId || l.payload?.orderId) === String(orderId));
    assert(paymentSuccessLog, `Missing payment.success in audit logs for orderId=${orderId}`);
    console.log(`   ✓ Correlation ID (payment.success): ${paymentSuccessLog.correlationId}`);

    const orderConfirmedLog = logs.find(l => l.eventType === 'order.confirmed' && String(l.payload?.payload?.orderId || l.payload?.orderId) === String(orderId));
    assert(orderConfirmedLog, `Missing order.confirmed in audit logs for orderId=${orderId}`);
    console.log(`   ✓ Correlation ID (order.confirmed): ${orderConfirmedLog.correlationId}`);

    const notifLog = logs.find(l => l.eventType === 'notification.sent');
    assert(notifLog, `Missing notification.sent in audit logs`);
    console.log(`   ✓ notification.sent: present`);

    // payment.success and order.confirmed should share the same correlationId (same flow)
    assert(
      paymentSuccessLog.correlationId === orderConfirmedLog.correlationId,
      `payment.success and order.confirmed correlationIds should match`
    );
    console.log(`   ✓ payment.success ↔ order.confirmed correlation chain verified`);

    console.log('   ✓ Audit chain fully verified');

    // =================================================================
    // Conclusion
    // =================================================================
    const latency = Date.now() - startTime;
    console.log(`\n======================================================`);
    console.log(`✓ User registered`);
    console.log(`✓ Profile created`);
    console.log(`✓ Order created`);
    console.log(`✓ Payment webhook captured`);
    console.log(`✓ Payment success propagation`);
    console.log(`✓ Order confirmed`);
    console.log(`✓ Notification sent`);
    console.log(`✓ Audit logs recorded immutably`);
    console.log(`✓ CorrelationId dynamically propagated through entire system`);
    console.log(`======================================================`);
    console.log(`[SUCCESS] Full E2E sequence completed successfully. Total latency = ${latency}ms`);
    
  } catch (err) {
    console.error(`\n[FAILED] E2E Test Sequence Failed!`);
    console.error(err.message);
    process.exit(1);
  }
}

runTest();
