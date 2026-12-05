# MK POS Business Rules

Status labels in this document are intentional: `Confirmed`, `Recommended`,
`TBD`, `Denied`, and `Missing source`.

## Confirmed

- Only MK2 and MK5 may perform sales.
- MK2 and MK5 do not create mutations for goods owned by themselves.
- A receiving officer with the required authority may inspect and approve a
  receipt; an additional Supervisor approval is not mandatory.
- Partial receipts cannot be sold.
- Receipt discrepancies remain pending and related stock remains Hold.
- Permanent loss follows a field SOP that is not yet available.
- Management determines sale prices; MK2 and MK5 prices may differ.
- Use category price when available, or an approved product-specific price.
- Homogeneous goods use FIFO.
- Assets use specific identity.
- Asset/Barkas requires an asset number.
- Residu/Ex. Property does not require an asset number.
- Dus/Duplek requires free-text information about bundles per kilogram.
- Item type may be free text or come from product master data.
- POS may show combined stock while retaining source-outlet identity.
- Payment supports cash and transfer.
- Transfer verification requires proof and a specific permission. The
  `payment.verify` permission is not granted by default; the responsible role
  remains TBD.
- Daily reports provide space for physical signatures; digital signatures are
  not approved requirements.
- Accumulated reports may be exported to Excel and compared by outlet.
- Mutation monetary value is optional and may be null.
- Mutation monetary value must not automatically equal sale price, category
  price, asset price, or revenue.
- Outlet routing follows the company outlet master.
- One account may have one or more roles.
- One account has exactly one outlet assignment.
- Outlet assignment is controlled by an authorized Admin.
- Users cannot change their assigned outlet or use an outlet switcher.
- Assignment changes require an audit event and session refresh/invalidation.
- Cashier shift is optional in the initial phase.
- Management has monitoring, dashboard, reporting, pricing, and approved
  cross-outlet reporting responsibilities, but no automatic transaction,
  receiving approval, payment verification, or account administration access.

## Recommended

- Use default-deny permission evaluation.
- Keep role names independent of outlet names.
- Model reporting scope separately from transaction outlet assignment.
- Keep mutation monetary value as an optional nullable field until its basis is
  approved.

## TBD

- Exact permission holder for transfer verification.
- Void transaction mechanism and approval requirements.
- Permanent-loss SOP.
- Basis for mutation monetary value.
- Actual outlet master and MK2/MK5 routing map.
- Final API contract.
- Transfer proof file format, storage, and retention.

## Denied

- Separate roles named Kasir MK2 and Kasir MK5.
- Multiple outlet assignment.
- User-controlled outlet switching.
- Automatic transaction authority for Admin or Superadmin.
- Treating frontend route guards as production security.

## Missing source

- Approved Requirement Analysis.
- Approved SRS.
- Company mutation-note and sales-note references.
- Approved daily and accumulation report templates.
- Permanent-loss SOP.
