# Gemini Project Map - Trading Order & Risk Engine

## Project Context
- **Project Name**: Trading Order & Risk Engine
- **Architecture**: Schema-Driven & Contract-First Architecture (Fastify REST + WebSockets + Zod Validation)
- **Status**: Phase 1 - Blueprint & Contract Review (PAUSED for CTO Approval)

## Architectural Constraints & Invariants
1. **Contract-First Invariant**: All domain models, API payloads, and event messages must be declared as locked Zod schemas in `shared/schemas/` before writing components or services.
2. **Zero-Unchecked-Data**: Every ingress boundary (HTTP, WebSockets, background tasks) must validate payloads via Zod parsing.
3. **Fail-Fast Boundary Validation**: Reject malformed or risk-violating requests immediately at the contract/risk layer with clean, structured `422 Unprocessable Entity` or `400 Bad Request` responses.

## System Blueprint & Schema Definitions

### 1. Ingress & Egress Data Contracts (`shared/schemas/`)
- [order.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/order.schema.ts):
  - `CreateOrderInputSchema`: Validates symbol, side (`BUY`|`SELL`), type (`MARKET`|`LIMIT`|`STOP_LOSS`|`TAKE_PROFIT`), positive quantity, leverage (1x-20x), and type-specific prices (e.g. required price for LIMIT orders).
  - `OrderExecutionReceiptSchema`: Validates successful receipt payload (`201 Created` / `200 OK`) containing orderId, status `ACCEPTED`, executed price, notional value, required margin, and remaining balance.
- [risk.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/risk.schema.ts):
  - `RiskLimitsConfigSchema`: Max Order Notional ($50,000 default) & Max Leverage (20x).
  - `AccountRiskProfileSchema`: Validates total balance, used margin, available balance, and leverage limits.
  - `RiskRejectionPayloadSchema`: Structured error response (`422 Unprocessable Entity`) detailing reason codes (`EXCEEDS_MAX_NOTIONAL`, `INSUFFICIENT_MARGIN`, `LEVERAGE_EXCEEDED`, `INVALID_PRICE_QUANTITY`, `CONTRACT_VALIDATION_ERROR`) with explicit metric breakdowns.

### 2. Risk Check Rules Engine Logic
- **Rule 1 (Price/Qty)**: Reject orders where `quantity <= 0` or (`type == LIMIT` and `price <= 0`).
- **Rule 2 (Max Notional)**: Reject orders where `quantity * referencePrice > maxOrderNotional` ($50,000 limit).
- **Rule 3 (Margin Check)**: Reject orders where `requiredMargin > availableBalance` (`requiredMargin = notionalValue / leverage`).
- **Rule 4 (Leverage Limit)**: Reject orders where `leverage > maxAllowedLeverage` (max 20x).

### 3. Service & State Architecture
- **In-Memory Order & Risk Engine**: Ultra-fast state evaluator for real-time order matching and risk checks.
- **Persistence Layer**: JSON/SQLite state store at `.tmp/trading_state.json`.
- **API Boundary**: Fastify HTTP Server + WebSockets stream.

## Active State & Deliverables
- [x] Local Architecture Governor skill created (`.agents/skills/architecture-governor/SKILL.md`)
- [x] Protocol Zero files initialized (`gemini.md`, `task_plan.md`, `findings.md`)
- [x] Phase 1 Discovery Questions locked with user
- [x] Initial Zod Data Contracts created:
  - [shared/schemas/order.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/order.schema.ts)
  - [shared/schemas/risk.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/risk.schema.ts)
  - [shared/schemas/index.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/index.ts)
- [ ] CTO Schema Review & Blueprint Approval (CURRENT STEP - PAUSED)
