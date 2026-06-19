const http = require('http');

const request = (options, data) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

async function testOrder() {
  console.log('Logging in...');
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: 'testdeploy2@example.com', password: 'password123' });

  if (loginRes.status !== 200) {
    console.error('Login failed:', loginRes);
    return;
  }
  
  const token = loginRes.data.accessToken;
  console.log('Logged in successfully.');

  console.log('Creating order...');
  const orderData = {
    userId: '6a33f79906a67188bce42d74',
    merchantId: 'merch123',
    amount: 100,
    itemsCount: 1
  };

  const orderRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/orders/internal/create',
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, orderData);

  console.log('Create order response:', orderRes);
}

testOrder().catch(console.error);
