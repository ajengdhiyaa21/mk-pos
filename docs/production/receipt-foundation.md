# R03A Receipt Foundation

Status: IMPLEMENTED — PENDING OWNER REVIEW

R03A adds a browser-local receipt domain over existing mutation source identities. It does not modify mutation records, enable Pricing, enable POS transactions, access a database, or implement production authorization.

Each receipt keeps stable receipt, source document, and source item identities; shipped, actual, approved, hold, rejected, unconfirmed excess, and shortage quantities; outlet/unit/item snapshots; and immutable receipt events. Approved quantity is the only future Pricing-eligible quantity.

Storage key: `mk-pos.main-preserved.receipts`, schema version 1. Malformed storage and write failures fail closed. Existing mutation storage is preserved. Browser-local storage is not transactional or cross-tab atomic.

`approvedReceiptSources()` is the read-only R03C contract for future Pricing integration. Pricing allocation, receipt UI, POS catalog, stock deduction, FIFO, and database persistence remain deferred.

Correction fails closed when Pricing allocation state is unknown. Disposal/return, reopening closed shortages, correction with allocations, FIFO tie-breaks, custom units, historical category/unit changes, and production database transaction design remain deferred decisions.
