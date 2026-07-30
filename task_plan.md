# Task Plan - Trading Order & Risk Engine

## Phase 0: Protocol Zero & Initialization
- [x] Initialize `.agents/skills/architecture-governor/SKILL.md`
- [x] Initialize B.L.A.S.T. files (`gemini.md`, `task_plan.md`, `findings.md`)
- [x] Submit 5 Discovery Questions to lock North Star & initial Zod schemas

## Phase 1: Blueprint (Schemas & System Design)
- [x] Draft initial Zod data contracts in `shared/schemas/`
  - [x] `shared/schemas/order.schema.ts` (CreateOrderInput, OrderExecutionReceipt, OrderEntity)
  - [x] `shared/schemas/risk.schema.ts` (RiskRejectionPayload, AccountRiskProfile, RiskCheckInput/Result)
  - [x] `shared/schemas/index.ts` (Export barrel file)
- [x] Finalize API endpoints & event message payload structures in `gemini.md`
- [ ] **PAUSED FOR CTO SCHEMA REVIEW & APPROVAL**

## Phase 2: Link (Connectivity & Infrastructure)
- [ ] Initialize package.json, TypeScript, Zod, Fastify dependencies
- [ ] Set up contract validation middleware & failure formatters
- [ ] Create minimal test harnesses/handshake scripts for contract validation

## Phase 3: Architect (3-Layer Implementation)
- [ ] Layer 1: Ingress Boundary Layer (HTTP/WebSocket Controllers with Zod parsing)
- [ ] Layer 2: Domain & Risk Logic Engine
- [ ] Layer 3: Persistence / Egress Layer (`.tmp/trading_state.json`)

## Phase 4: Stylize & Polish
- [ ] Structured Error Handling & Logging
- [ ] Fail-Fast Boundary Verification Suite

## Phase 5: Trigger & Deployment
- [ ] Automated end-to-end integration tests & validation checks
