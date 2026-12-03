# Docteur X project brief

A single-player, installable campus escape game for iPhone Safari on iOS 26.3.1. It runs on GitHub Pages. Game state stays local in IndexedDB and travels via a copy-and-paste save code. Use synthetic content until personal material is approved for the public repository and site.

## Architecture and release criteria

- Proposed stack is TypeScript, Vite, a small DOM renderer, Vitest, and Playwright. Keep authored content, the game runtime, persistence, and PWA integration in separate modules.
- Ordered zone IDs in `src/content/zone-sequence.json` control progression. Discover definitions by stable ID. Adding a zone takes its definition and a sequence entry. Reordering and removing playable zones use sequence edits. Required cross-zone dependencies need a valid fallback or a validation failure before release. The reveal is terminal.
- Persist the last committed gameplay snapshot, including a scene or dialogue checkpoint when it affects play. Reorder by stable ID. Migrate references to removed content explicitly or surface recovery and preserve the old save.
- Encode a game identifier, envelope version, save schema version, compact UTF-8 JSON, and corruption checksum as one unpadded Base64URL string. Treat it as readable to anyone holding the code. Validate before replacing a save. Target 512 characters for a representative Phase 0 fixture and measure realistic late-game saves before deciding on compression.
- Install from Safari with **Open as Web App**. Provide export and import for moving existing Safari progress to the Home Screen app. Guarantee offline launch and resume once the shell and current zone are cached. Preserve progress when a destination needs a network fetch. Budget under 100 MB cached after a full playthrough. Target under one second for transitions with assets ready on a physical iPhone.

### Phase 0 implementation

- A single IndexedDB transaction compares the loaded revision, writes the snapshot, and reports success only after commit. A stale window must reload before saving. Legacy snapshots migrate in memory and upgrade on the next explicit write. A removed zone opens recovery, where the original snapshot can be exported and an explicit valid import can replace it.
- The save envelope holds the game ID, envelope version, save schema, and snapshot as a compact JSON array. A 32-bit FNV-1a checksum over the UTF-8 JSON detects corruption. The representative Archive fixture takes 94 characters.
- Zone definitions live in `src/content/zones/`. Optional `requires` IDs must occur earlier in the active sequence. Removing a sequence entry leaves its definition available for reuse but takes it out of progression. Invalid definitions or sequences fail the automated checks.
- The production build precaches its shell and bundled fixtures in a cache keyed by scope and build contents. An update waits for existing app windows to close before activating. New zones with separately fetched assets will need their own caching and transition handling.
- Run `npm ci`, `npx playwright install chromium webkit`, and `npm run check` for unit tests, the production build, and browser tests. To check the local production build on Simulator, serve `npm run preview` and open the loopback URL ending in `/ariel_game/` in Safari. Use the displayed offline status before testing with the preview stopped.
- The `Phase 0 checks` job runs on PRs into `main` and on the resulting commits in `main`. After release approval, dispatch **Publish GitHub Pages** from `main` with the full approved SHA. The workflow checks ancestry and the selected commit's successful CI run before building that revision. It records the published SHA and URL in the run summary.

### Phase 1 implementation

- A playable zone defines hotspots and one item puzzle. The puzzle names distinct pickup and target hotspots, an item, a solved outcome, and an ordered hint list. Add a new zone as a content definition and sequence entry. Each fixture can be solved with its own item and hints after a reorder.
- An item is held between pickup and a successful use. A wrong target leaves it held. Selection is temporary UI state. Pickup, hint reveal, solution, and transition each commit one snapshot before the UI shows the change. A successful use records the solution and consumes the item in the same write. Continue unlocks after the solution. The next zone starts with an empty inventory.
- Schema 3 stores the active puzzle ID, stage, and number of revealed hints. Schema 1 and 2 saves keep the saved zone and checkpoint and start the local puzzle fresh. The reveal stays terminal. A changed puzzle ID or shortened hint list that invalidates a save opens recovery and preserves the original. Keep the puzzle ID and the meaning of its stages stable for compatible edits.

## Phase gates

- **Phase 0.** Build the shell, storage, zone sequence, and synthetic fixtures. Test fresh defaults, IndexedDB round-trip, ordered writes and aborted writes, code round-trip into fresh storage, invalid import preservation, and legacy migration through both import and load. Test data-only reorder/removal, invalid sequences, and saved IDs after edits. Test app, manifest, icons, and worker under the Pages subpath and an offline relaunch. On Simulator, install from Safari, launch standalone, save, force-quit, resume, export and import into a clean context, and verify the Safari-to-Home-Screen transfer and fixture reordering.
- **Phase 1.** Build and test the gameplay model and renderer with a dummy zone. Cover hotspots, item acquisition and use, puzzle outcomes and hints, and sequence transitions. Add a second dummy zone via content.
- **Phase 2.** Build the Dorm Room vertical slice. Verify the outfit and sound gesture, puzzle and hints, hotspot feedback, and cold-start and mid-puzzle resume.
- **Remaining zones.** Hallway, Campus Bar, Recording Studio, Underground Tunnels, and Reveal. Each playable zone needs art, usable hotspots, relevant items and NPCs, a tested puzzle and hint ladder, and a cold tester who can finish with the designed hints. Test tunnel and reveal checkpoints, the keepsake, and replay.
- **Release.** Check installation, two-device save transfer, offline behavior, simulated eviction recovery, cache size, and transition timing. Run the acceptance suite on Simulator and check installation, touch, audio, and timing on a physical iPhone.

## Dorm Room design

- The app has one Home Screen identity and starts the Dorm Room at the site root. The old Dorm Room preview URL redirects to the root. During fixture testing, the Fixture saves link opens the existing save flow on the same origin. Online launches at the root check the network for the current page and fall back to the cached build offline.
- Start on the room art with Ariel's portrait dialogue and a wardrobe cue. After outfit confirmation, stay on the room view for the lock click, its caption, and Ariel's reaction.
- The lockbox in the drawer orders three clues by its engraved integral, football, and heart. Use the notebook for the integral, the deflated ball for the second digit, and the back of Violaine's photo for the third. The player must tap the hidden mattress under the bed and confirm moving it to reach the ball. Blow into the microphone to inflate it, with a touch fallback if microphone access is unavailable.
- The torn page in the jacket pocket shows only three coordinates. Explain their meaning in a later stage. Keep the laptop track and board-game unlock optional.
- Open the lockbox to learn Elie's emergency signal. Tap directly on the zoomed-in radiator to knock. Accept the correct count regardless of timing after the box has been opened. Elie answers and opens the door to the Hallway.

## Future features

- **Typed actions.** Explore a text box that accepts one natural-language action at a time. A small language model could map the request to an authored game action shared with the tap controls. The game validates the action against the current scene and owns its effects. Keep any hosted API key server-side and give required actions a local fallback so players can finish offline. Defer this feature until after the first version.
