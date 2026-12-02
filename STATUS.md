# Project status

Updated December 1, 2026.

- **Current checkpoint.** [Phase 0 PR #1](https://github.com/rebeccajaubert/ariel_game/pull/1) is open for Rebecca’s review.
- **Completed.** Installable TypeScript/Vite shell, synthetic zone fixtures, versioned IndexedDB saves with recovery, and copy-and-paste save transfer. The representative save is 94 characters. Local production build passed, along with 18 unit tests and six browser tests in Chromium and WebKit under `/ariel_game/`.
- **iOS Simulator.** On iPhone 17 Pro with iOS 26.3.1 (23D8133), installed from Safari with **Open as Web App**, launched from the Home Screen with clean storage, and pasted a Safari export to restore Archive checkpoint 2. Saved checkpoint 3 in the standalone app, force-quit it, stopped the local server, and relaunched offline with checkpoint 3 intact. A temporary build changing only the fixture sequence preserved the saved zone and checkpoint through a service worker update. The next zone followed the new order from Archive to Atrium. Exported Atrium checkpoint 1 from the standalone app and imported it into a clean private Safari context on a fresh loopback origin.
- **CI.** The first PR run passed. GitHub Actions’ `Phase 0 checks` is required on `main`.
- **Next action.** Review PR #1. Live Pages acceptance remains pending until explicit approval to publish a checked `main` revision. Record the deployed SHA and repeat the iOS checks at the live URL after publication.
