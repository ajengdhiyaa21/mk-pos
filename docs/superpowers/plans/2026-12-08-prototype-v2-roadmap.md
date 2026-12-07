# MK POS Prototype V2 Documentation Plan

> For agentic workers: use superpowers:subagent-driven-development or superpowers:executing-plans to implement future batches. Steps use checkbox syntax.

**Goal:** Record approved MK POS Prototype V2 requirements and P0–P7 roadmap without changing application source code.

**Architecture:** Add repository guidance and prototype documentation. requirements.md is the business source of truth; roadmap.md is the batch contract; progress.md is the handoff status.

**Tech Stack:** Markdown documentation; existing Go/Gin, Go templates, Tailwind v4, and vanilla JavaScript remain unchanged.

**Spec:** User-provided P1 requirements.

## Global Constraints
- P1 only creates documentation.
- Do not modify Go, HTML, CSS, JavaScript, routes, dependencies, or lockfiles.
- Do not delete Persediaan or Pengaturan Harga during P1.
- Do not implement login, backend, database, or P2.
- Do not commit, push, merge, or rebase.

## Review Focus
- Legacy inventory/pricing language is baseline-only; verify in requirements and progress.
- Buyer name is mandatory; verify in requirements and roadmap.
- Mutations and sales are independent; verify in requirements and roadmap.
- Mock auth is browser-only; verify in AGENTS, requirements, and roadmap.
- Roadmap stops before implementation; verify progress and P1 boundaries.

### Task 1: Repository guidance
Files: Create AGENTS.md.
- [ ] Record branch, scope, legacy-feature, design, skill, and verification rules.

### Task 2: Final requirement source
Files: Create docs/prototype/requirements.md.
- [ ] Record item categories, conditional asset fields, units, mutation independence, POS, payment, roles, mock accounts, active pages, and exclusions.

### Task 3: Roadmap and acceptance contract
Files: Create docs/prototype/roadmap.md.
- [ ] Define each batch, dependencies, acceptance criteria, test methods, and limitations.

### Task 4: Progress and open decisions
Files: Create docs/prototype/progress.md and docs/prototype/open-decisions.md.
- [ ] Mark P0 complete and P1 ready for review.
- [ ] Record only unresolved SOP, authority, routing, and document-detail questions.

### Task 5: Verification
- [ ] Check referenced paths exist.
- [ ] Confirm forbidden active requirements occur only as exclusions or legacy notes.
- [ ] Run git diff --check and git status --short --branch.

