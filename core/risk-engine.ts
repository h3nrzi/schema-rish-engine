import {
  CreateOrderInput,
  AccountRiskProfile,
  RiskLimitsConfig,
  RiskCheckResult,
} from '../shared/schemas/index.js';

export class RiskEngine {
  /**
   * Pure Pre-Trade Risk Evaluation Function
   */
  public evaluateOrder(
    order: CreateOrderInput,
    account: AccountRiskProfile,
    limits: RiskLimitsConfig,
    marketReferencePrice: number
  ): RiskCheckResult {
    const timestamp = new Date().toISOString();

    // Determine execution / valuation price
    const executionPrice = order.price && order.price > 0 ? order.price : marketReferencePrice;

    // Rule 1: Invalid Price or Quantity Check
    if (order.quantity <= 0 || executionPrice <= 0) {
      return {
        passed: false,
        rejection: {
          accountId: order.accountId,
          status: 'REJECTED',
          reasonCode: 'INVALID_PRICE_QUANTITY',
          message: 'Order quantity and price must be strictly positive numbers',
          details: {
            fieldErrors: [
              { path: 'quantity', message: `Given: ${order.quantity}` },
              { path: 'price', message: `Given: ${executionPrice}` },
            ],
          },
          timestamp,
        },
      };
    }

    // Rule 2: Max Order Notional Limit Check
    const calculatedNotional = order.quantity * executionPrice;
    if (calculatedNotional > limits.maxOrderNotional) {
      return {
        passed: false,
        rejection: {
          accountId: order.accountId,
          status: 'REJECTED',
          reasonCode: 'EXCEEDS_MAX_NOTIONAL',
          message: `Order notional value of $${calculatedNotional.toFixed(2)} exceeds maximum limit of $${limits.maxOrderNotional.toFixed(2)}`,
          details: {
            attemptedNotional: calculatedNotional,
            maxAllowedNotional: limits.maxOrderNotional,
          },
          timestamp,
        },
      };
    }

    // Rule 3: Leverage Limit Check
    const maxLeverageAllowed = Math.min(limits.maxLeverage, account.maxLeverageLimit);
    if (order.leverage > maxLeverageAllowed) {
      return {
        passed: false,
        rejection: {
          accountId: order.accountId,
          status: 'REJECTED',
          reasonCode: 'LEVERAGE_EXCEEDED',
          message: `Attempted leverage ${order.leverage}x exceeds maximum allowed leverage of ${maxLeverageAllowed}x`,
          details: {
            attemptedLeverage: order.leverage,
            maxAllowedLeverage: maxLeverageAllowed,
          },
          timestamp,
        },
      };
    }

    // Rule 4: Account Available Margin Check
    const requiredMargin = calculatedNotional / order.leverage;
    if (requiredMargin > account.availableBalance) {
      return {
        passed: false,
        rejection: {
          accountId: order.accountId,
          status: 'REJECTED',
          reasonCode: 'INSUFFICIENT_MARGIN',
          message: `Required margin of $${requiredMargin.toFixed(2)} exceeds available account balance of $${account.availableBalance.toFixed(2)}`,
          details: {
            requiredMargin,
            availableBalance: account.availableBalance,
            attemptedNotional: calculatedNotional,
            attemptedLeverage: order.leverage,
          },
          timestamp,
        },
      };
    }

    // All Risk Rules Passed Successfully
    return {
      passed: true,
      calculatedNotional,
      requiredMargin,
    };
  }
}

export const riskEngine = new RiskEngine();
