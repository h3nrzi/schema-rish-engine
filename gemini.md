# Gemini Project Map - Trading Order & Risk Engine

## Project Context
- **Project Name**: Trading Order & Risk Engine
- **Architecture**: Schema-Driven & Contract-First Architecture (Fastify REST + WebSockets + Zod Validation)
- **Status**: Phase 2 (Link) & Phase 3 (Architect) Complete — PAUSED for CTO Test Audit Review

## Architectural Constraints & Invariants
1. **Contract-First Invariant**: All domain models, API payloads, and event messages must be declared as locked Zod schemas in `shared/schemas/` before writing components or services.
2. **Zero-Unchecked-Data**: Every ingress boundary (HTTP, WebSockets, background tasks) must validate payloads via Zod parsing.
3. **Fail-Fast Boundary Validation**: Reject malformed or risk-violating requests immediately at the contract/risk layer with clean, structured `422 Unprocessable Entity` or `400 Bad Request` responses.

## System Blueprint & Schema Definitions

### 1. Ingress & Egress Data Contracts (`shared/schemas/`)
- [order.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/order.schema.ts):
  - `CreateOrderInputSchema`: Validates symbol, side (`BUY`|`SELL`), type (`MARKET`|`LIMIT`|`STOP_LOSS`|`TAKE_PROFIT`), positive quantity, leverage (1x-20x), and type-specific prices.
  - `OrderExecutionReceiptSchema`: Validates successful receipt payload (`201 Created` / `200 OK`) containing orderId, status `ACCEPTED`, executed price, notional value, required margin, and remaining balance.
- [risk.schema.ts](file:///Users/hossein/Projects/schema-risk-engine/shared/schemas/risk.schema.ts):
  - `RiskLimitsConfigSchema`: Max Order Notional ($50,000 default) & Max Leverage (20x).
  - `AccountRiskProfileSchema`: Validates total balance, used margin, available balance, and leverage limits.
  - `RiskRejectionPayloadSchema`: Structured error response (`422 Unprocessable Entity`) detailing reason codes (`EXCEEDS_MAX_NOTIONAL`, `INSUFFICIENT_MARGIN`, `LEVERAGE_EXCEEDED`, `INVALID_PRICE_QUANTITY`, `CONTRACT_VALIDATION_ERROR`) with explicit metric breakdowns.

### 2. Implemented Architecture Core
- [core/state-store.ts](file:///Users/hossein/Projects/schema-risk-engine/core/state-store.ts): In-memory state manager ($100k balance) synchronized atomically to `.tmp/trading_state.json`.
- [core/risk-engine.ts](file:///Users/hossein/Projects/schema-risk-engine/core/risk-engine.ts): Pre-trade invariants engine evaluating Rules 1–4.
- [server.ts](file:///Users/hossein/Projects/schema-risk-engine/server.ts): Fastify HTTP API on port 3000 enforcing zero-unchecked-data boundaries.
- [tools/test_risk_engine.ts](file:///Users/hossein/Projects/schema-risk-engine/tools/test_risk_engine.ts): Automated risk verification suite (6/6 tests passing).

## Active State & Deliverables
- [x] Local Architecture Governor skill created (`.agents/skills/architecture-governor/SKILL.md`)
- [x] Protocol Zero files initialized (`gemini.md`, `task_plan.md`, `findings.md`)
- [x] Phase 1 Zod Data Contracts approved
- [x] Phase 2 & 3 Core Architecture built and verified
- [ ] CTO Audit Review of Test Logs & State Persistence (CURRENT STEP - PAUSED)
