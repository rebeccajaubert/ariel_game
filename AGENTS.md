# Working on Docteur Offenstat

Start with `STATUS.md`, then read the relevant section of `docs/PROJECT.md`. Use the current Git branch, working tree, and referenced PR or commit to verify the handoff. Read earlier chats only when a missing decision affects the work.

## Coding and review

- Start each phase and PR by asking whether it makes the codebase healthier. Agree on the design and acceptance criteria before implementing.
- Keep changes small and scoped. Reuse existing code where its behavior fits. Prefer readable names and direct control flow. Add abstractions for demonstrated reuse or a real boundary.
- Use comments sparingly. Explain a compatibility constraint, invariant, or surprising decision when the code cannot. Put lasting design rationale in `docs/PROJECT.md`.
- Write behavior tests for the phase. Missing coverage for required behavior, save loss, and soft-locks block approval. Treat cosmetic refinements as optional unless they affect usability or acceptance.

## Git and publishing

- Use `main` as the integration branch. Create short-lived feature branches and open focused PRs. Require passing CI before squash-merging. Keep direct pushes, force pushes, and deletion of `main` blocked once the initial branch is bootstrapped.
- Keep PR checks and Pages deployment in separate workflows. Merging does not deploy. On explicit release approval, manually publish a selected commit from `main` after checks pass for that revision. Record the deployed SHA and verify the live URL.
- Keep credentials, save codes, and personal material awaiting approval out of public commits, branches, PRs, and artifacts.
- At each meaningful checkpoint, update `STATUS.md` with verified progress, pending gates, and the next action. Use the PR and Git history for the detailed record.
