# Docteur Offenstat project brief

A single-player, installable campus escape game for iPhone Safari on iOS 26.3.1. It runs on GitHub Pages. Game state stays local in IndexedDB and travels via a copy-and-paste save code. Use synthetic content until personal material is approved for the public repository and site.

## Architecture and release criteria

- Proposed stack is TypeScript, Vite, a small DOM renderer, Vitest, and Playwright. Keep authored content, the game runtime, persistence, and PWA integration in separate modules.
- Ordered zone IDs in `src/content/zone-sequence.json` control progression. Discover definitions by stable ID. Adding a zone takes its definition and a sequence entry. Reordering and removing playable zones use sequence edits. Required cross-zone dependencies need a valid fallback or a validation failure before release. The reveal is terminal.
- Persist the last committed gameplay snapshot, including a scene or dialogue checkpoint when it affects play. Reorder by stable ID. Migrate references to removed content explicitly or surface recovery and preserve the old save.
- Encode a game identifier, envelope version, save schema version, compact UTF-8 JSON, and corruption checksum as one unpadded Base64URL string. Treat it as readable to anyone holding the code. Validate before replacing a save. Target 512 characters for a representative Phase 0 fixture and measure realistic late-game saves before deciding on compression.
- Install from Safari with **Open as Web App**. Provide export and import for moving existing Safari progress to the Home Screen app. Guarantee offline launch and resume once the shell and current zone are cached. Preserve progress when a destination needs a network fetch. Budget under 100 MB cached after a full playthrough. Target under one second for transitions with assets ready on a physical iPhone.

## Phase gates

- **Phase 0.** Build the shell, storage, zone sequence, and synthetic fixtures. Test fresh defaults, IndexedDB round-trip, ordered writes and aborted writes, code round-trip into fresh storage, invalid import preservation, and legacy migration through both import and load. Test data-only reorder/removal, invalid sequences, and saved IDs after edits. Test app, manifest, icons, and worker under the Pages subpath and an offline relaunch. On Simulator, install from Safari, launch standalone, save, force-quit, resume, export and import into a clean context, and verify the Safari-to-Home-Screen transfer and fixture reordering.
- **Phase 1.** Build and test the gameplay model and renderer with a dummy zone. Cover hotspots, item acquisition and use, puzzle outcomes and hints, and sequence transitions. Add a second dummy zone via content.
- **Phase 2.** Build the Dorm Room vertical slice. Verify the outfit and sound gesture, puzzle and hints, hotspot feedback, and cold-start and mid-puzzle resume.
- **Remaining zones.** Hallway, Campus Bar, Recording Studio, Underground Tunnels, and Reveal. Each playable zone needs art, usable hotspots, relevant items and NPCs, a tested puzzle and hint ladder, and a cold tester who can finish with the designed hints. Test tunnel and reveal checkpoints, the keepsake, and replay.
- **Release.** Check installation, two-device save transfer, offline behavior, simulated eviction recovery, cache size, and transition timing. Run the acceptance suite on Simulator and check installation, touch, audio, and timing on a physical iPhone.
