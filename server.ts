import Fastify from 'fastify';
import cors from '@fastify/cors';
import { v4 as uuidv4 } from 'uuid';
import {
  CreateOrderInputSchema,
  OrderEntity,
  OrderExecutionReceipt,
  RiskRejectionPayload,
} from './shared/schemas/index.js';
import { stateStore } from './core/state-store.js';
import { riskEngine } from './core/risk-engine.js';

const fastify = Fastify({
  logger: false,
});

await fastify.register(cors, {
  origin: '*',
});

// Market Reference Prices Map
const MARKET_REFERENCE_PRICES: Record<string, number> = {
  'BTC-USD': 60000,
  'ETH-USD': 3000,
  'SOL-USD': 150,
};

/**
 * GET /api/risk-profile
 * Returns the current account risk profile & available balance
 */
fastify.get('/api/risk-profile', async (req, reply) => {
  const profile = stateStore.getAccountRiskProfile();
  return reply.status(200).send(profile);
});

/**
 * GET /api/orders
 * Returns list of executed / stored orders
 */
fastify.get('/api/orders', async (req, reply) => {
  const orders = stateStore.getOrders();
  return reply.status(200).send(orders);
});

/**
 * POST /api/reset
 * Resets state store for testing harness
 */
fastify.post('/api/reset', async (req, reply) => {
  stateStore.resetState();
  return reply.status(200).send({ message: 'State successfully reset' });
});

/**
 * POST /api/orders
 * Primary Ingress Endpoint - Contract Validation & Pre-Trade Risk Evaluation
 */
fastify.post('/api/orders', async (req, reply) => {
  const body = req.body;
  const timestamp = new Date().toISOString();

  // 1. Boundary Contract Validation via Zod SafeParse
  const parsed = CreateOrderInputSchema.safeParse(body);

  if (!parsed.success) {
    const rawAccountId = typeof body === 'object' && body && 'accountId' in body && typeof body.accountId === 'string'
      ? body.accountId
      : 'UNKNOWN';

    const rejectionPayload: RiskRejectionPayload = {
      accountId: rawAccountId,
      status: 'REJECTED',
      reasonCode: 'CONTRACT_VALIDATION_ERROR',
      message: 'Contract Validation Error: Incoming order payload violates Zod schema contract',
      details: {
        fieldErrors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || 'root',
          message: issue.message,
        })),
      },
      timestamp,
    };

    return reply.status(422).send(rejectionPayload);
  }

  const orderInput = parsed.data;
  const account = stateStore.getAccountRiskProfile();
  const limits = stateStore.getRiskLimits();
  const referencePrice = MARKET_REFERENCE_PRICES[orderInput.symbol] ?? (orderInput.price || 100);

  // 2. Pre-Trade Risk Checks Evaluation
  const riskResult = riskEngine.evaluateOrder(orderInput, account, limits, referencePrice);

  if (!riskResult.passed) {
    return reply.status(422).send(riskResult.rejection);
  }

  // 3. Execution & State Update
  const executionPrice = orderInput.price && orderInput.price > 0 ? orderInput.price : referencePrice;
  const orderId = uuidv4();

  // Reserve required margin
  try {
    stateStore.reserveMargin(riskResult.requiredMargin);
  } catch (err: any) {
    const rejectionPayload: RiskRejectionPayload = {
      orderId,
      accountId: orderInput.accountId,
      status: 'REJECTED',
      reasonCode: 'INSUFFICIENT_MARGIN',
      message: err.message || 'Margin reservation failed',
      details: {
        requiredMargin: riskResult.requiredMargin,
        availableBalance: account.availableBalance,
      },
      timestamp,
    };
    return reply.status(422).send(rejectionPayload);
  }

  // Save Order Entity
  const orderEntity: OrderEntity = {
    id: orderId,
    accountId: orderInput.accountId,
    symbol: orderInput.symbol,
    side: orderInput.side,
    type: orderInput.type,
    quantity: orderInput.quantity,
    price: orderInput.price,
    stopPrice: orderInput.stopPrice,
    leverage: orderInput.leverage,
    status: 'ACCEPTED',
    notionalValue: riskResult.calculatedNotional,
    requiredMargin: riskResult.requiredMargin,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  stateStore.addOrder(orderEntity);

  const updatedAccount = stateStore.getAccountRiskProfile();

  // Construct Order Execution Receipt Payload
  const receipt: OrderExecutionReceipt = {
    orderId,
    accountId: orderInput.accountId,
    symbol: orderInput.symbol,
    side: orderInput.side,
    type: orderInput.type,
    status: 'ACCEPTED',
    quantity: orderInput.quantity,
    executedPrice: executionPrice,
    notionalValue: riskResult.calculatedNotional,
    requiredMargin: riskResult.requiredMargin,
    remainingBalance: updatedAccount.availableBalance,
    timestamp,
  };

  return reply.status(201).send(receipt);
});

// Server Initialization
const PORT = 3000;
const HOST = '127.0.0.1';

export async function startServer() {
  try {
    await fastify.listen({ port: PORT, host: HOST });
    console.log(`🚀 Fastify Trading Order & Risk Engine running on http://${HOST}:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// Auto start if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
