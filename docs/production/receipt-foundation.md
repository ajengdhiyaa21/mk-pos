# R03A Receipt Foundation

Status: R03A.1 ACCEPTED WITH LIMITATIONS

R03A adds a browser-local receipt domain over existing mutation source identities. It does not modify mutation records, enable Pricing, enable POS transactions, access a database, or implement production authorization.

Each receipt keeps stable receipt, source document, and source item identities; shipped, actual, approved, hold, rejected, unconfirmed excess, and shortage quantities; outlet/unit/item snapshots; and immutable receipt events. Approved quantity is the only future Pricing-eligible quantity.

Storage key: `mk-pos.main-preserved.receipts`, schema version 1. Malformed storage and write failures fail closed. Existing mutation storage is preserved. Browser-local storage is not transactional or cross-tab atomic.

`approvedReceiptSources()` is the read-only R03C contract for future Pricing integration. Receipt confirmation reads the persisted mutation repository, requires a `Dalam Pengiriman` source and exact item identity, and derives origin, destination, quantity, and unit from that record. Caller snapshots are not authoritative; missing or malformed mutation storage fails closed.

Correction requires explicit allocation state. Unknown state and any allocated/non-zero state are rejected. With `{ status: 'none', quantity: 0 }`, only quantity buckets may change; source identity and history remain stable, bucket sums must remain valid, and write failure cannot return success.

Acceptance limitations: source lifecycle currently supports `Dalam Pengiriman`; subsequent receipt lifecycle integration is carried into R03B. Complex allocation correction still requires an owner business decision. Browser interaction testing has not been performed. Production persistence, authentication, and authorization remain deferred.

Correction fails closed when Pricing allocation state is unknown. Disposal/return, reopening closed shortages, correction with allocations, FIFO tie-breaks, custom units, historical category/unit changes, and production database transaction design remain deferred decisions.
