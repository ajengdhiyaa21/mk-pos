# Permission Matrix

## Batch 2 enforcement status

The existing permission catalog and grants are unchanged. Batch 2 middleware
uses the existing authorization evaluator and does not add grants or wildcard
permissions.

Permission checks are **enforced in isolated middleware tests**. Existing
business routes are **UNPROTECTED / PENDING INTEGRATION** because no login or
trusted production session exists yet. Proposed page policies must not be
treated as actual enforcement.

`payment.verify` remains not granted by default. Reporting scope remains
distinct from transaction scope and its production breadth remains TBD.
This is the development baseline. `Confirmed` reflects approved business
decisions. `Recommended` is an implementation proposal. `TBD` requires a
business decision. `Denied` must not be granted by default.

| Resource/action | Kasir | Pengirim | Penerima | Supervisor | Management | Admin | Superadmin |
|---|---|---|---|---|---|---|---|
| Sale at assigned MK2/MK5 | Confirmed | Denied | Denied | TBD | Denied default | Denied | Denied |
| View sellable stock | Confirmed | Recommended | Recommended | Recommended | Confirmed by scope | TBD | TBD |
| Create/submit mutation | Denied | Confirmed | Denied | TBD | Denied default | Denied | Denied |
| Inspect receipt | Denied | Denied | Confirmed | TBD | Denied | Denied | Denied |
| Approve receipt | Denied | Denied | Confirmed if authorized | Not mandatory | Denied default | Denied | Denied |
| Record discrepancy | Denied | Denied | Confirmed | TBD | Read-only | Denied | Denied |
| Verify payment | Not granted by default | Not granted by default | Not granted by default | TBD | Not granted by default | Not granted by default | Not granted by default |
| Change sale price | Denied | Denied | Denied | TBD | Confirmed | TBD | TBD |
| Cross-outlet reporting | Denied | Denied | Denied | TBD | Confirmed by scope | TBD | TBD |
| Manage accounts/roles | Denied | Denied | Denied | Denied | Denied default | Confirmed | Confirmed |

Admin and Superadmin do not automatically receive business transaction
permissions. Effective permission is the union of permissions granted by the
user's roles, evaluated with default deny and without outlet privilege
escalation.

## Batch 1A authorization validation

The Batch 1A evaluator accepts only the defined permission catalog and its
compatible scope:

- Transaction permissions use assigned-outlet scope.
- Reporting permissions use reporting scope.
- Administrative identity management uses global scope.
- Empty or unknown scopes fail closed.
- A known permission ID with an incompatible resource/action/scope fails
  closed.
- `payment.verify` is defined but not granted by default; its responsible role
  remains TBD.
