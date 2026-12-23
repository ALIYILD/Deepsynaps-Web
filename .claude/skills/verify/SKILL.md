---
name: verify
description: Check that a change to DeepSynaps website really works before calling it done. Use after any code change, before opening or merging a PR, and when asked to verify, test or prove something.
---

# Verify DeepSynaps website

## Run

```bash
npm ci
npm test
npm run build
```

When the change touches these areas, or before a release:

```bash
npm run lint
```

## See it working

Start it with `npm run dev`, open the changed screen in a real browser, and walk the journey a user would. Check the empty, error and loading states, and a phone width.

## Pass means

- Every command exits 0. Skipped, incomplete or not run is not a pass.
- The change does what was asked, shown by a test that fails without it.
- No test, threshold, baseline or guard was weakened to get there.

## Report

Give the commit, each command with its real result and test counts, a screenshot for anything visible, and what you did not check. If a failure also happens on `main`, show that.

## Baseline, 23 December 2026

Tests and build passed. Lint fails on `main` with 10 errors, so do not add to them.
