# EigenLab AI — Phase 12 Step-by-Step Explanation Engine

Deterministic engine in backend/app/services/explanation_engine.py.
Endpoint: GET /api/calculations/{record_id}/explanation?level=beginner|academic|expert

Each structured step contains step_number, title, formula, explanation,
input, output, latex, verification and visualization, plus what, why,
substitution, intermediate_result, meaning and next.

Levels: Beginner (simple wording, complete derivations), Academic
(university-level), Expert (compact formulas and numerical diagnostics).

All explanations are generated from actual centralized calculation records.
An external language model is optional and not required.
