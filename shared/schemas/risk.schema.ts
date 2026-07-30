import { z } from 'zod';
import { CreateOrderInputSchema, OrderSideSchema, OrderTypeSchema } from './order.schema.js';

/**
 * Standardized Risk Rejection Reason Codes
 */
export const RiskReasonCodeSchema = z.enum([
  'EXCEEDS_MAX_NOTIONAL',
  'INSUFFICIENT_MARGIN',
  'LEVERAGE_EXCEEDED',
  'INVALID_PRICE_QUANTITY',
  'CONTRACT_VALIDATION_ERROR',
]);

export type RiskReasonCode = z.infer<typeof RiskReasonCodeSchema>;

/**
 * Structured Risk Rejection Payload (422 Response)
 */
export const RiskRejectionPayloadSchema = z.object({
  orderId: z.string().optional(),
  accountId: z.string(),
  status: z.literal('REJECTED'),
  reasonCode: RiskReasonCodeSchema,
  message: z.string(),
  details: z.object({
    attemptedNotional: z.number().optional(),
    maxAllowedNotional: z.number().optional(),
    requiredMargin: z.number().optional(),
    availableBalance: z.number().optional(),
    attemptedLeverage: z.number().optional(),
    maxAllowedLeverage: z.number().optional(),
    fieldErrors: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
  timestamp: z.string().datetime(),
});

export type RiskRejectionPayload = z.infer<typeof RiskRejectionPayloadSchema>;

/**
 * Account Risk State Profile
 */
export const AccountRiskProfileSchema = z.object({
  accountId: z.string(),
  totalBalance: z.number().min(0, 'Balance cannot be negative'),
  usedMargin: z.number().min(0, 'Used margin cannot be negative'),
  availableBalance: z.number().min(0, 'Available balance cannot be negative'),
  maxLeverageLimit: z.number().min(1).max(20).default(20),
});

export type AccountRiskProfile = z.infer<typeof AccountRiskProfileSchema>;

/**
 * Global Risk Engine Limits Configuration
 */
export const RiskLimitsConfigSchema = z.object({
  maxOrderNotional: z.number().positive().default(50000), // Default $50,000 USD limit
  maxLeverage: z.number().min(1).max(20).default(20),     // Default max 20x leverage
});

export type RiskLimitsConfig = z.infer<typeof RiskLimitsConfigSchema>;

/**
 * Input Payload for Pre-Trade Risk Evaluation
 */
export const RiskCheckInputSchema = z.object({
  order: CreateOrderInputSchema,
  referencePrice: z.number().positive('Reference price must be positive'),
  account: AccountRiskProfileSchema,
  limits: RiskLimitsConfigSchema.default({ maxOrderNotional: 50000, maxLeverage: 20 }),
});

export type RiskCheckInput = z.infer<typeof RiskCheckInputSchema>;

/**
 * Output Result of Pre-Trade Risk Check Evaluation
 */
export const RiskCheckResultSchema = z.discriminatedUnion('passed', [
  z.object({
    passed: z.literal(true),
    calculatedNotional: z.number().positive(),
    requiredMargin: z.number().positive(),
  }),
  z.object({
    passed: z.literal(false),
    rejection: RiskRejectionPayloadSchema,
  }),
]);

export type RiskCheckResult = z.infer<typeof RiskCheckResultSchema>;
