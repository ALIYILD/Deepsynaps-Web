# DeepSynaps website

## How we work

- **Goal, not steps:** requests say the outcome. Choose the method, and ask only when a decision cannot be undone.
- **Prove it:** run the `verify` skill before saying a change is done, and show the evidence.
- **Review:** run `/code-review` in a fresh session before merging, using `REVIEW.md`.
- **Merging:** Netlify publishes `main` to deepsynaps.ai. Merge only after the tests, the build and a look at the changed pages.
- **Target:** JavaScript bundle below 400 kB (500 kB when measured), with no broken pages.
- **Principles:** read `docs/PRODUCT.md`, `docs/DESIGN.md` and `docs/SECURITY.md` when a change touches them.
