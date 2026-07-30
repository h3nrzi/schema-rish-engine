import { startServer } from '../server.js';

const API_BASE = 'http://127.0.0.1:3000';

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('🧪 RUNNING AUTOMATED TRADING ORDER & RISK ENGINE TEST SUITE');
  console.log('======================================================\n');

  // Start Server in-process
  await startServer();

  let passedTests = 0;
  let totalTests = 0;

  async function assertScenario(
    name: string,
    payload: any,
    expectedStatus: number,
    expectedReasonCode?: string
  ) {
    totalTests++;
    console.log(`\n------------------------------------------------------`);
    console.log(`▶ TEST ${totalTests}: ${name}`);
    console.log(`Payload:`, JSON.stringify(payload, null, 2));

    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log(`Response Code: ${res.status}`);
      console.log(`Response Body:`, JSON.stringify(data, null, 2));

      let pass = res.status === expectedStatus;
      if (expectedReasonCode && data.reasonCode !== expectedReasonCode) {
        pass = false;
        console.error(`❌ Reason code mismatch: Expected "${expectedReasonCode}", got "${data.reasonCode}"`);
      }

      if (pass) {
        console.log(`✅ TEST PASSED`);
        passedTests++;
      } else {
        console.error(`❌ TEST FAILED (Expected status ${expectedStatus})`);
      }
    } catch (err) {
      console.error(`❌ TEST EXCEPTION:`, err);
    }
  }

  // 0. Reset State
  await fetch(`${API_BASE}/api/reset`, { method: 'POST' });

  // 1. Valid MARKET Order (0.5 BTC @ $60,000 = $30,000 notional, 10x leverage -> Pass, 201)
  await assertScenario(
    'Valid MARKET Order ($30,000 Notional, 10x Leverage)',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'MARKET',
      quantity: 0.5,
      leverage: 10,
    },
    201
  );

  // 2. Valid LIMIT Order (0.2 BTC @ $50,000 = $10,000 notional, 5x leverage -> Pass, 201)
  await assertScenario(
    'Valid LIMIT Order ($10,000 Notional, 5x Leverage)',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'LIMIT',
      quantity: 0.2,
      price: 50000,
      leverage: 5,
    },
    201
  );

  // 3. Rejected Max Notional Order (1.0 BTC @ $60,000 = $60,000 notional > $50k -> Fail 422 EXCEEDS_MAX_NOTIONAL)
  await assertScenario(
    'Rejected Order Exceeding Max Notional ($60,000 > $50,000 Limit)',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'MARKET',
      quantity: 1.0,
      leverage: 10,
    },
    422,
    'EXCEEDS_MAX_NOTIONAL'
  );

  // 4. Rejected Insufficient Margin Order ($40,000 notional @ 1x leverage requires $40k margin, available is ~$95k - $3k - $2k = $95k, wait: let's test 0.8 BTC @ $60,000 = $48k notional, 1x leverage = $48k margin when balance is depleted)
  // Let's create an order that exceeds remaining balance
  await assertScenario(
    'Rejected Order Exceeding Available Margin',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'MARKET',
      quantity: 0.8, // 0.8 * 60,000 = $48,000 notional @ 1x leverage -> $48,000 required margin
      leverage: 1,  // Remaining balance after previous tests: total $100k - $3k (test 1) - $2k (test 2) = $95k available. Let's make leverage 0.5? No, max 1x leverage. Wait! Let's submit 0.8 BTC with 1x leverage ($48,000 margin) after submitting 0.8 BTC with 1x leverage ($48,000 margin) first!
    },
    201
  );

  await assertScenario(
    'Rejected Order Exceeding Available Margin (Second Order Exceeds Balance)',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'MARKET',
      quantity: 0.8, // Another $48,000 margin, but available balance is now ~$47,000 -> Fail 422 INSUFFICIENT_MARGIN
      leverage: 1,
    },
    422,
    'INSUFFICIENT_MARGIN'
  );

  // 5. Rejected Contract Validation Error (Negative quantity / missing type fields)
  await assertScenario(
    'Rejected Malformed Payload (Negative Quantity & Missing Side)',
    {
      accountId: 'ACC-1001',
      symbol: 'BTC-USD',
      type: 'LIMIT',
      quantity: -5.0,
      leverage: 1,
    },
    422,
    'CONTRACT_VALIDATION_ERROR'
  );

  // Print Summary
  console.log('\n======================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED`);
  console.log('======================================================\n');

  // Fetch final risk profile
  const profileRes = await fetch(`${API_BASE}/api/risk-profile`);
  const profile = await profileRes.json();
  console.log('🏁 FINAL ACCOUNT RISK PROFILE:', JSON.stringify(profile, null, 2));

  process.exit(passedTests === totalTests ? 0 : 1);
}

runTestSuite().catch((err) => {
  console.error('Fatal error running test suite:', err);
  process.exit(1);
});
