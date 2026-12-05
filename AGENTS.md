# MK POS Development Guide

## Overview

MK POS is a Go/Gin server-rendered retail operations application for POS,
inventory, inter-outlet mutation, receiving, discrepancy handling, pricing,
reporting, and audit workflows.

## Stack and commands

- Go 1.22 module target, Gin HTTP server.
- Server-rendered HTML templates under `web/templates/`.
- Tailwind CSS v4 source in `web/static/css/input.css`.
- Vanilla JavaScript ES modules under `web/static/js/`.
- `go test ./...` compiles packages; it is not a functional test suite until
  test files exist.
- `go build ./...` verifies Go buildability.
- `npm run build:css` builds CSS when frontend dependencies are installed.
- `make dev` runs the development server.

Do not install or upgrade dependencies without explicit approval when no
lockfile is present. Do not install global packages.

## Repository structure

- `cmd/server/`: server entry point.
- `internal/router/`: route registration and page metadata.
- `internal/handler/`: HTTP handlers.
- `internal/render/`: template rendering.
- `internal/domain/`: planned domain models and domain rules.
- `internal/service/`: planned service interfaces and mock services.
- `internal/data/`: existing sample data; migrate access behind services.
- `web/templates/`: layouts, partials, and pages.
- `web/static/js/core/`: shared browser behavior.
- `web/static/js/pages/`: page-specific behavior.
- `docs/`: requirements, architecture, roadmap, progress, and testing notes.

## Business rule references

The current source of truth is `docs/requirements/business-rules.md` plus
approved user decisions. Do not change a confirmed rule unilaterally. Rules
that are not decided must remain explicitly marked TBD.

- Only MK2 and MK5 may sell.
- One account has one outlet assignment and may have multiple roles.
- Management reporting scope does not grant transaction authority.
- Partial receipts remain pending and related stock remains Hold.
- Hold stock cannot be sold.
- Receiving approval is performed by an authorized receiving officer; a
  Supervisor approval is not mandatory.
- Category pricing and approved product-specific pricing are distinct.
- Homogeneous goods use FIFO; assets use specific identity.

## Permission and outlet scope

Use default-deny authorization. Role names must not encode outlet names.
Keep user account, employee identity, role, permission, outlet assignment,
active outlet, responsibility, and session context separate. A user cannot
change their assigned outlet or switch outlets independently. Management may
have cross-outlet reporting scope without gaining transaction permission.

Frontend guards are simulation only; production authorization and data
isolation must be enforced server-side.

## Mock service architecture

Keep domain and business simulation in Go behind service interfaces. Pages and
JavaScript should consume service-shaped data rather than owning the source of
truth. JavaScript may manage interaction and rendering state, but important
business rules must not exist only in JavaScript. The future API adapter must
be replaceable without redesigning pages.

## UI/UX principles

- Preserve the Orange Corporate / Orange Operations Console direction.
- Keep existing pages unless a usability, accessibility, or consistency need
  justifies a change.
- Prefer clear operational status, task priority, and compact tables over
  decorative cards or excessive animation.
- Provide loading, empty, error, success, disabled, and confirmation states.
- Keep forms labelled and keyboard accessible.

## Workflow for changes

1. Reconcile requirements and identify unresolved decisions.
2. Write or update the implementation plan before code changes.
3. Implement one independently testable batch at a time.
4. Review UI/UX and security impact incrementally.
5. Run the relevant tests and record actual evidence.
6. Use verification-before-completion before claiming success.

## Documentation policy

Update the smallest relevant document when a decision, architecture boundary,
test result, or progress state changes. Do not duplicate source requirements.
Mark statements as Confirmed, Recommended, TBD, Denied, or Missing source.
Never store credentials or real employee data in the repository.

## Git and security rules

- Do not reset, clean, stash, merge, rebase, commit, or push without approval.
- Preserve user changes, including untracked `tmp/` content.
- Do not deploy or implement production backend/database in frontend readiness
  batches.
- Do not claim security or functional readiness from UI-only behavior.
- Do not claim tests passed when only compilation or `no test files` was
  observed.
