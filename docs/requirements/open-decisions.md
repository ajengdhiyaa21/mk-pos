# Open Decisions

These decisions remain unresolved and must not be silently invented.

| ID | Decision | Why it matters | Can defer? |
|---|---|---|---|
| OD-01 | Who receives `payment.verify`? | Determines action authorization | Yes, before payment batch |
| OD-02 | What is the void workflow? | Determines transaction states and audit | Yes, before POS completion |
| OD-03 | Permanent-loss SOP | Determines final discrepancy state | Yes, keep Hold/Pending first |
| OD-04 | Mutation monetary value basis | Prevents incorrect financial calculation | Yes, field remains nullable |
| OD-05 | Actual outlet master/routing | Required for mutation validation | No, needed before mutation workflow |
| OD-06 | API contract details | Needed for backend handoff | Yes, draft principles first |
| OD-07 | Transfer proof format/storage | Needed for payment integration | Yes, before upload implementation |
