# MB-04 — Master Barang Hybrid Requirements

Status: **DRAFT — PENDING OWNER APPROVAL**

MB-04 owner review: **APPROVED WITH MINOR REVISIONS**. MB-05 implementation remains pending owner approval.

## Scope

Master Barang tetap menjadi identitas global, sedangkan mutation, receipt, pricing, FIFO, sales, permission, dan transaksi tetap scoped sesuai outlet. Barang manual tetap sah; standardisasi tidak menjadi prasyarat Pricing atau POS.

## Contract identities

- **Official identity:** stable `masterItemId`, standard name, category, aliases, status.
- **Proposal group:** normalized name + category; bukan stok, harga, atau identity operasional.
- **Proposal source:** immutable reference ke `sourceDocumentId`, `sourceItemId`, outlet, original name, dan quantity.
- **Operational identity:** mutation item, receipt, pricing allocation, asset identity, dan sales allocation.
- **Historical snapshot:** nama/kategori/kondisi/quantity/harga/source pada dokumen atau transaksi saat berhasil disimpan.
- **Current identity analysis:** laporan opsional berdasarkan official identity terkini, tidak menggantikan snapshot.

## Data contract

```text
MasterItem {
  id, standardName, categoryId, unit, aliases[], status,
  createdAt, updatedAt
}
Alias { id, masterItemId, normalizedName, displayName, status, createdAt }
ProposalGroup { id, normalizedName, categoryId, status, createdAt, updatedAt }
ProposalSource {
  id, proposalGroupId, sourceDocumentId, sourceItemId, sourceOutlet,
  originalName, quantity, unit, createdAt
}
MutationItem { ..., masterItemId: string|null }
StandardizationHistory {
  id, action, masterItemId, affectedIds[], before, after, reason, actorId, at
}
PendingOperation { id, operation, sourceKey, state, attempts, lastError, updatedAt }
AuditEvent { id, actorId, action, entityType, entityId, before, after, reason, at }
```

`unit` pada Master Barang dipertahankan untuk compatibility, tetapi tidak otomatis mengisi satuan Mutasi Keluar. Data lama tanpa `masterItemId` tetap valid.

## Rules and traceability

| ID | Requirement | Planned enforcement | Status baseline |
|---|---|---|---|
| MB-01.01 | Official item, autocomplete, manual input, proposal, review | Separate reference/proposal model; manual path remains | Partial |
| MB-01.02 | Proposal only after successful send | Idempotent post-send pending operation | Not implemented |
| MB-01.03 | Normalized grouping, source traceability, no fuzzy merge | Deterministic normalized group key | Not implemented |
| MB-01.04 | Stable ID, standard name, aliases, status | Official item + alias uniqueness index | Partial |
| MB-01.05 | Separate standardization permission | Independent action permissions | Not implemented |
| MB-01.06 | Unstandardized goods still flow operationally | Existing receipt/pricing eligibility unchanged | Partial |
| MB-01.07 | Group only with same official identity and operational keys | Pricing/POS grouping key includes identity and source traceability | Partial |
| MB-01.08 | No historical rewrite | Snapshot fields remain immutable; history records linking | Partial |
| MB-01.09 | Complete audit trail | Append-only event contract; frontend is MVP limitation | Partial |
| MB-01.10 | Proposal in Daftar Barang, no new tab | Status/filter in existing tab | Not implemented |
| MB-02.01 | Global identity, local operations | No outlet on official identity; source remains scoped | Partial |
| MB-02.02 | Normalized uniqueness within category | Standard/alias collision index | Not implemented |
| MB-02.03 | Inactive blocked for new selection, old drafts preserved | Draft validation requires replace/release | Not implemented |
| MB-02.04 | Independent reference-search permission | Minimal read API, no prices/stocks/logs | Not implemented |
| MB-02.05 | Name/category autofill and lock, unit not autofilled | `masterItemId` + release/replace controls | Not implemented |
| MB-02.06 | Rejected proposal stays rejected; reopen requires reason | Proposal state machine and history | Not implemented |
| MB-02.07 | Cross-category merge prohibited | Category guard and separate correction flow | Not implemented |
| MB-02.08 | Safe correction with reason/audit | Re-link operation preserving operational data | Not implemented |
| MB-02.09 | Admin/Superadmin default standardization | Least-privilege permission matrix | Partial |
| MB-02.10 | Send valid if proposal creation fails; retryable | Pending outbox keyed per source item | Not implemented |

## Permission recommendation

Recommend separate permissions for `master-reference.search`, `master-items.read`, `master-items.manage`, `master-proposals.review`, `master-standardization.link`, `master-standardization.alias`, `master-standardization.merge`, `master-standardization.correct`, `master-standardization.reopen`, and `master-audit.read`. These names are technical recommendations, not new business rules.

| Action | Recommended permission | Default | Sensitivity |
|---|---|---|---|
| Search active reference | `master-reference.search` | Pengirim with mutation permission may receive minimal data | Ordinary, deny-by-default |
| Read official records | `master-items.read` | Existing approved readers | Ordinary |
| CRUD official records | `master-items.manage` | Existing management actors | Sensitive |
| Review/approve/reject proposal | `master-proposals.review` | Admin/Superadmin; explicit grant otherwise | Sensitive |
| Create/link identity | `master-standardization.link` | Admin/Superadmin; explicit grant otherwise | Sensitive |
| Add/edit/remove alias | `master-standardization.alias` | Admin/Superadmin; explicit grant otherwise | Sensitive |
| Reopen proposal | `master-standardization.reopen` | Explicit grant only | Sensitive |
| Merge identity | `master-standardization.merge` | Explicit grant only | High risk |
| Correct category | `master-standardization.correct` | Explicit grant only | High risk |
| Correct standardization | `master-standardization.correct` | Explicit grant only | High risk |
| Reactivate identity | `master-items.manage` + reason policy | Existing management actors | Sensitive |
| Read audit history | `master-audit.read` | Explicit grant; no source transaction expansion | Sensitive |

The search permission returns only active ID, standard name, category, aliases, and status. It never grants management, prices, stock, transactions, audit history, or other-outlet source visibility.

The search API exposes only active ID/name/category/aliases. It never exposes price, stock, transaction, audit, or unauthorized outlet source data. Admin and Superadmin receive standardization permissions by default; other users require explicit grants.

## Integration contract

- Mutation selection stores nullable `masterItemId`; manual input stores `null`.
- Selecting a reference fills and locks name/category; unit remains independently editable.
- Release restores manual editing without deleting operational fields.
- Draft hydration preserves the reference.
- Send validates active/existing reference or requires explicit release/replacement.
- Sent documents snapshot original name/category and reference ID.
- Receipt and Pricing copy reference identity without rewriting source snapshots.
- POS groups only matching outlet, identity, category, unit, condition, active price, and homogeneous rules.
- Individual assets remain separate; FIFO uses receipt time and source allocations.

## Recovery contract

Proposal grouping key: normalized name + category. Source idempotency key: source document ID + source item ID. Send success is never rolled back if proposal creation fails. A pending operation records failure and can retry without creating a second mutation, proposal group, or proposal source. Browser localStorage cannot provide atomic cross-namespace transactions or production-grade concurrency.

The frontend foundation also requires reconciliation from immutable sent documents, because a pending-operation write can itself fail. MB-06 must scan sent documents/source items against proposal sources and create a deterministic pending intent without resending the mutation. Operation ID, proposal grouping key, and source idempotency key are distinct. Concurrent tabs remain last-write/conflict risk in localStorage and require backend durable outbox/concurrency control.

Compatibility rules: legacy records without `masterItemId` remain manual and valid; existing duplicate names are not deleted or auto-merged; inactive names remain protected from new collisions; unknown references fail closed for selection/standardization but do not rewrite old snapshots; merged identities retain old IDs and trace history.

Category correction and standardization correction are deferred to MB-07/MB-08. They must not rewrite asset numbers, units, source allocations, availability, FIFO, or historical snapshots. A sold or partially sold item receives no new availability from standardization.

## Acceptance gates

MB-04 is accepted only after the plan is approved. MB-05–MB-10 must preserve old data, pass existing regression tests, add focused tests, and stop on malformed storage, unauthorized scope, unknown references, or non-idempotent writes.

Roadmap after Hybrid completion: functional UAT H.2.4–H.10, defect resolution, Functional Freeze, repository-based Operational Dummy Data & Scenario Simulation, Full UI/UX Redesign, Final Frontend Acceptance, Backend Development, Frontend-backend Integration, Production UAT, and Deployment. Dummy data and redesign are deferred until functional flows are accepted.
