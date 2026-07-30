# Research & Key Findings - Trading Order & Risk Engine

## Architectural Guidelines
- **Contract Location**: All Zod validation schemas reside under `shared/schemas/`.
- **TypeScript Derivation**: Types must be exported using `z.infer<typeof Schema>` to eliminate dual-definition drift.
- **Fail-Fast Error Format**: Standardize error payloads using a uniform JSON response structure for validation failures.

## System Notes & Decisions
*(Findings, benchmark results, and dependency decisions will be documented here as development proceeds)*
