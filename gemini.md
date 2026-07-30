# Gemini Project Map - Trading Order & Risk Engine

## Project Context
- **Project Name**: Trading Order & Risk Engine
- **Architecture**: Schema-Driven & Contract-First Architecture
- **Status**: Protocol 0 (Initialization & Discovery)

## Architectural Constraints & Invariants
1. **Contract-First Invariant**: All domain models, API payloads, and event messages must be declared as locked Zod schemas in `shared/schemas/` before writing components or services.
2. **Zero-Unchecked-Data**: Every ingress boundary (HTTP, WebSockets, background tasks) must validate payloads via Zod parsing.
3. **Fail-Fast Boundary Validation**: Reject malformed requests immediately at the contract layer with clean, structured error responses.

## System Blueprint & Schema Definitions
*(To be populated following user response to B.L.A.S.T. Discovery Questions)*

## Active State & Deliverables
- [x] Local Architecture Governor skill created (`.agents/skills/architecture-governor/SKILL.md`)
- [x] Protocol Zero files initialized (`gemini.md`, `task_plan.md`, `findings.md`)
- [ ] North Star & Initial Zod Data Contracts locked
- [ ] Blueprint review & approval
