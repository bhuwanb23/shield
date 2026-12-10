# SHIELD — Documentation Index

## Current stage

**Information gathering and documentation. No implementation authorized yet.**

This folder holds the project information supplied by the user. The initial idea is captured in full substance rather than reduced to a feature summary. Formatting is normalized for readability.

## Document register

| Order | Document | Source | Status | Contents |
|---|---|---|---|---|
| 01 | [Product definition](01-product-definition.md) | User's initial SHIELD idea | Proposed; technical stack and folder plan superseded where conflicting by document 02 | Identity, problem, personas, complete feature set, user flows, design system, original technical specification, limitations, judging criteria, build priorities, original folder plan, safer-outcome example, and at-a-glance summary |
| 02 | [Revised tech stack](02-revised-tech-stack.md) | User's second submission | Latest proposed technical direction; not independently validated | Language philosophy; Rust/Axum backend; Cloudflare edge; browser WASM ML; TypeScript frontend and extension; LLM configuration; security; DevOps; revised folder plan; performance targets; replacement rationale |

## Current technical direction

Document 02 supersedes document 01's technology choices and implementation folder structure where they conflict:

- **Backend:** Rust + Axum + Tokio, proposed deployment on Fly.io rather than Node.js/Express on Vercel.
- **Edge:** Rust/WASM Cloudflare Workers.
- **On-device processing:** Rust/WASM for ML-related processing, PII stripping, feature extraction, and pattern matching, with ONNX Runtime Web proposed for inference.
- **Frontend and extension:** Strict TypeScript, React, Vite, and MV3; shared UI components.
- **Planned application layout:** Separate `backend/`, `edge/`, `ml-engine/`, `frontend/`, and `extension/` areas, plus CI workflows.

These are documented proposals, not installed tools or completed systems. The original product brief remains intact. No new implementation priority decision is inferred from technical details; inconsistencies with earlier scope or privacy requirements remain for later clarification.

## Product definition navigation

The first document contains:

1. Product identity
2. The problem and competitive gap
3. User personas
4. Complete feature set: Scan Mode, Crisis Mode, and shared features
5. User flows
6. Design system
7. Technical specification
8. Honest limitations
9. Judging criteria alignment
10. Build priority matrix
11. Proposed implementation folder structure
12. One safer outcome and one limitation

It also includes the original at-a-glance summary and closing.

## How future information will be organized

- Add each new substantial submission as the next numbered document: `02-descriptive-topic.md`, `03-descriptive-topic.md`, and so on. These are naming examples, not existing files.
- Use lowercase, hyphenated filenames and meaningful headings.
- Update the document register when new information arrives.
- Preserve original source meaning and identify the source and status of each document.
- Mark assistant analysis or recommendations separately; do not present them as user-approved requirements.
- If new information revises an earlier requirement, document the revision and its relationship to the earlier source instead of silently rewriting history.
- Split into topic subfolders only when the volume warrants it; keep the workspace simple during intake.

## Validation boundary

No external research or resource verification has been performed. In particular, the emergency contacts and reporting pathways in the original brief are US-oriented source material, not a verified, globally applicable safety guide. Eligibility rules, evidence-handling guidance, resource links, privacy guarantees, confidence calibration, performance claims, deadlines, and architectural consistency require review before production use. This note does not amend the original brief.
