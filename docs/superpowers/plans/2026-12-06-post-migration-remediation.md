# Post-Migration Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the approved post-migration repository hygiene, Go line-ending policy, generated-CSS investigation, and handover documentation updates without changing application behavior.

**Architecture:** Keep runtime source and authentication behavior unchanged. Remove only approved temporary artifacts from the Git index, add narrowly scoped repository policies, establish whether CSS regeneration is reproducible, and record evidence in the existing progress documents.

**Tech Stack:** Git, Go 1.26 toolchain, Tailwind CSS v4.3.5, npm lockfile, PowerShell, Markdown documentation.

**Spec:** User-provided Post-Migration Remediation master prompt in the current conversation.

## Global Constraints

- Do not change authentication, session, CSRF, authorization, outlet scope, business rules, dependencies, or lockfiles.
- Do not install Python or Playwright, run the server, create credentials, commit, push, merge, rebase, reset, stash, clean, or renormalize the repository.
- Use `git rm --cached -- tmp/batch2-review tmp/build-errors.log` only for the two approved artifacts.
- Preserve all local `tmp/` files physically.
- Keep Batch 3A status `IMPLEMENTED — PENDING MANUAL ACCEPTANCE & SOURCE CODE REVIEW`.
- Do not start Batch 3B.

## Review Focus

- Tracked temporary artifacts must leave the index while remaining physically available.
- `.gitignore` must retain all existing rules and contain only the three approved additions.
- Go files must have an LF policy without substantive source or formatting changes.
- CSS source detection must not be narrowed unless evidence proves the current scan is too broad.
- Two identical CSS builds must produce identical output before generated CSS is accepted as reproducible.

### Task 1: Repository hygiene and preflight baseline

**Files:**
- Modify: `.gitignore` only if the approved three-rule diff has been verified (no additional edit expected).
- Index only: `tmp/batch2-review`, `tmp/build-errors.log`.

**Interfaces:**
- Consumes: Existing HEAD `46168d6`, current approved `.gitignore` diff, local tmp artifacts.
- Produces: Two approved artifacts removed from the Git index, local files preserved, and verified ignore rules.

- [ ] Verify branch, HEAD, tracking, staged state, and exact `.gitignore` diff.
- [ ] Verify the two files are not runtime/build/test inputs by repository search.
- [ ] Run `git rm --cached -- tmp/batch2-review tmp/build-errors.log`.
- [ ] Verify `git ls-files`, `git check-ignore`, `Test-Path`, and `git status`.

### Task 2: Go line-ending policy

**Files:**
- Create: `.gitattributes`.

**Interfaces:**
- Consumes: Existing repository Git configuration and 46 tracked Go files.
- Produces: `*.go text eol=lf` policy with no Go source content changes.

- [ ] Add exactly `*.go text eol=lf` while preserving the otherwise absent attributes file state.
- [ ] Verify `git check-attr text eol -- <Go files>`.
- [ ] Verify `git ls-files --eol -- "*.go"` and report actual working-tree/index line endings.
- [ ] Verify normalized Go content has no substantive diff and `gofmt` on normalized content emits no diff.

### Task 3: Generated CSS reproducibility investigation

**Files:**
- Inspect: `web/static/css/input.css`, `web/static/css/app.css`, `package.json`, `package-lock.json`, templates, and JavaScript.
- Modify: `web/static/css/app.css` only if the approved reproducibility evidence requires accepting a generated result.

**Interfaces:**
- Consumes: Tailwind v4.3.5 input/source registration and current CSS baseline hash/size.
- Produces: Evidence for source detection, two-build reproducibility, selector/declaration comparison, and a documented CSS decision.

- [ ] Record CSS hash/size before the first build.
- [ ] Inspect automatic source detection, `@source` paths, working directory, ignore behavior, and relevant input files.
- [ ] Run `npm run build:css`, record hash/size/exit code.
- [ ] Run `npm run build:css` again, record hash/size/exit code.
- [ ] Compare HEAD, pre-build, first-build, and second-build CSS for line endings, selectors, declarations, and ordering.
- [ ] Keep configuration unchanged unless evidence proves source detection is incorrect; accept generated CSS only if output is reproducible and source-valid.

### Task 4: Documentation and full verification

**Files:**
- Modify: `docs/progress/development-handover.md`.
- Modify: `docs/progress/development-progress.md`.
- Modify: `docs/testing/testing-strategy.md` only if needed to record sandbox/terminal evidence.

**Interfaces:**
- Consumes: Task 1–3 evidence and current repository history.
- Produces: Accurate handover/progress records without claiming manual acceptance or managed scans.

- [ ] Record pre-existing `.gitignore` change and unknown origin.
- [ ] Record HEAD/commit history, laptop environment, sandbox distinction, skill status, CSS evidence, and remediation status.
- [ ] Preserve Batch 3A pending acceptance and Batch 3B not started.
- [ ] Run `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, normalized gofmt check, JS syntax checks, CSS build verification, `git diff --check`, `git diff --cached --check`, and final status checks.
- [ ] Scan changed tracked/staged/documentation files for secrets without displaying values.
- [ ] Confirm no commit or push occurred and report remaining limitations.

## Acceptance Criteria

1. Approved tmp artifacts are no longer tracked but remain local.
2. Approved ignore rules are verified and no unrelated ignore rule changed.
3. `.gitattributes` contains `*.go text eol=lf`.
4. No substantive Go source changes occur.
5. CSS root cause is evidenced as reproducible, corrected minimally, or explicitly blocked.
6. Handover/progress documentation matches actual state.
7. Verification results and limitations are recorded.
8. No credentials or secrets are added.
9. No commit/push occurs.
10. Batch 3A remains pending acceptance and Batch 3B remains unstarted.
