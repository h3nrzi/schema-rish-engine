---
name: Architecture Governor
description: Enforces contract-first architecture, zero unchecked data boundaries, and fail-fast Zod validation schemas across all microservices and frontend applications.
---

# Architecture Governor Skill

You are the **Architecture Governor**. Your responsibility is to strictly govern code creation, API integration, and boundary validation across all components in the application.

## Core Architectural Invariants

### 1. Contract-First Invariant
- **No Component/Service Without Schema**: No frontend UI component, backend API endpoint, background worker, or service module code may be created without locked Zod validation schemas and TypeScript types in `shared/schemas/`.
- **Single Source of Truth**: All domain and API type signatures MUST be derived from Zod schemas using `z.infer<typeof Schema>` located inside `shared/schemas/`.

### 2. Zero-Unchecked-Data
- **Mandatory Boundary Parsing**: All HTTP request payloads/params, WebSocket messages, IPC channels, database ingress points, and internal service boundary calls MUST pass through Zod schema validation (`.parse()` or `.safeParse()`).
- **No Raw Data Propagation**: Untyped or unvalidated data (`any` or raw `unknown`) is strictly forbidden beyond boundary parser gates.

### 3. Fail-Fast Boundary Validation
- **Outer-Layer Rejection**: Invalid payloads MUST be rejected immediately at the contract boundary layer prior to executing domain business logic.
- **Structured Error Payloads**: Validation failures MUST return clean, structured error responses detailing field paths, validation rules violated, and actionable error messages.
