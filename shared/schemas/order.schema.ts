import { z } from 'zod';

export const OrderSideSchema = z.enum(['BUY', 'SELL']);
export type OrderSide = z.infer<typeof OrderSideSchema>;

export const OrderTypeSchema = z.enum(['MARKET', 'LIMIT', 'STOP_LOSS', 'TAKE_PROFIT']);
export type OrderType = z.infer<typeof OrderTypeSchema>;

export const OrderStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'EXECUTED', 'CANCELLED']);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

/**
 * Ingress Order Creation Schema
 * Enforces strictly positive quantity and conditional price requirements.
 */
export const CreateOrderInputSchema = z
  .object({
    accountId: z.string().min(1, 'Account ID is required'),
    symbol: z.string().min(1, 'Trading symbol is required'),
    side: OrderSideSchema,
    type: OrderTypeSchema,
    quantity: z.number().positive('Quantity must be strictly greater than 0'),
    price: z.number().positive('Price must be strictly greater than 0').optional(),
    stopPrice: z.number().positive('Stop price must be strictly greater than 0').optional(),
    leverage: z.number().min(1, 'Leverage must be at least 1x').max(20, 'Leverage cannot exceed 20x').default(1),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'LIMIT' && (data.price === undefined || data.price <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price'],
        message: 'Limit orders require a positive price',
      });
    }
    if ((data.type === 'STOP_LOSS' || data.type === 'TAKE_PROFIT') && (data.stopPrice === undefined || data.stopPrice <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stopPrice'],
        message: `${data.type} orders require a positive stopPrice`,
      });
    }
  });

export type CreateOrderInput = z.infer<typeof CreateOrderInputSchema>;

/**
 * Validated Order State Entity
 */
export const OrderEntitySchema = z.object({
  id: z.string().uuid(),
  accountId: z.string(),
  symbol: z.string(),
  side: OrderSideSchema,
  type: OrderTypeSchema,
  quantity: z.number().positive(),
  price: z.number().positive().optional(),
  stopPrice: z.number().positive().optional(),
  leverage: z.number().positive(),
  status: OrderStatusSchema,
  notionalValue: z.number().positive(),
  requiredMargin: z.number().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type OrderEntity = z.infer<typeof OrderEntitySchema>;

/**
 * Successful Execution Receipt Payload (200 / 201 Response)
 */
export const OrderExecutionReceiptSchema = z.object({
  orderId: z.string(),
  accountId: z.string(),
  symbol: z.string(),
  side: OrderSideSchema,
  type: OrderTypeSchema,
  status: z.literal('ACCEPTED'),
  quantity: z.number().positive(),
  executedPrice: z.number().positive(),
  notionalValue: z.number().positive(),
  requiredMargin: z.number().positive(),
  remainingBalance: z.number().min(0),
  timestamp: z.string().datetime(),
});

export type OrderExecutionReceipt = z.infer<typeof OrderExecutionReceiptSchema>;
