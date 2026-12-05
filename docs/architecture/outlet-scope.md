# Outlet Scope

## Batch 2 session and middleware boundary

The resolved session context contains one server-validated assigned outlet.
Middleware passes the requested outlet to the existing authorization evaluator;
it never accepts outlet authority from the browser. Cross-outlet operational
requests are denied. Reporting scope is not converted into transaction scope.

Existing routes do not yet enforce this policy and remain **UNPROTECTED /
PENDING INTEGRATION** until Batch 3A.
## Confirmed model

- Each account has exactly one assigned outlet.
- Assignment is controlled by an authorized Admin.
- The user cannot change the assignment or switch active outlets.
- Role names do not include outlet names.
- Management may receive cross-outlet reporting scope through permission,
  without receiving transaction authority in other outlets.

## Separate concepts

```text
User account → Employee identity → Roles → Effective permissions
                         ↓
                One outlet assignment
                         ↓
                  Session context
```

Reporting scope is separate from transaction outlet assignment. A service must
check both the requested resource and the user's permitted scope.

Batch 1A `Authorize` reuses assignment validation for the assigned outlet and
also validates that the requested outlet map key matches `Outlet.ID`. The
`HasOutletScope` helper is intentionally a pure assigned-ID predicate; callers
that have a catalog must validate the catalog entry before using it for
authorization.

Reporting coverage remains a simulation boundary. The current evaluator can
represent reporting permission scope, but the exact Management reporting
dataset scope is not a production data-access policy and remains an integration
decision for a later batch.

The Batch 1B mock master-data service reuses the same simulated outlet fixture
provider as the identity mock. This keeps outlet IDs, codes, names, and types
consistent without claiming that the fixture is the company's approved outlet
master or routing map. Duplicate fixture IDs are rejected before records are
converted to maps.

## Session invalidation

An assignment change must create an audit event and invalidate or refresh the
affected session. The exact mechanism is Recommended and must be finalized
when the API contract is designed.
