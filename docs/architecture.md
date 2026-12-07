# CEO 72 — The Living Boardroom Architecture

## Core Principle
Deterministic business simulation mathematics are strictly isolated from generative AI commentary. Gemini provides context-aware stakeholder dialogue and executive narration via server-side Express routes, while pure TypeScript engines govern all KPI transitions, adaptive crisis triggers, counterfactual replay, and leadership scoring.

## Layers
1. **Deterministic Engine (`src/engine/`)**:
   - `consequenceEngine.ts`: Bounded 0–100 KPI rules with state-dependent compounding modifiers.
   - `eventEngine.ts`: Threshold-driven crisis triggers and tactical resolution handlers.
   - `simulationEngine.ts`: Immutable state machine governing the 72-hour, 3-stage mandate.
   - `replayEngine.ts`: Isolated counterfactual state cloning for What-If comparisons.
   - `assessmentEngine.ts`: Evidence-grounded 5-dimension Leadership Passport scoring.
2. **Server Proxy (`server.ts`)**:
   - `/api/ai/boardroom` & `/api/ai/analyze`: Server-only `@google/genai` (`gemini-4-hydrogen`) calls returning validated JSON schemas.
   - `/api/sessions`: Optional Supabase PostgreSQL persistence when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided; cleanly reports `local_demo` otherwise.
3. **Interactive Workspace (`src/pages/` & `src/components/`)**:
   - Executive Overview, Crisis Room, AI Boardroom, Decision Centre, Butterfly Effect & What-If Lab, and Leadership Passport.
