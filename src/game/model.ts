import type { ZoneSequence } from '../content/sequence'
import type { PuzzleProgress, Snapshot } from '../save/snapshot'

export type GameAction =
  | { type: 'inspect' | 'use'; hotspotId: string }
  | { type: 'hint' | 'advance' }

interface Outcome {
  message: string
  snapshot?: Snapshot
}

export function applyAction(sequence: ZoneSequence, snapshot: Snapshot, action: GameAction): Outcome {
  const zone = sequence.get(snapshot.zoneId)
  if (zone?.kind !== 'playable') return { message: 'There is no further passage.' }

  const { puzzle } = zone
  const progress: PuzzleProgress = snapshot.progress ?? { puzzleId: puzzle.id, stage: 'searching', hints: 0 }

  function commit(next: PuzzleProgress, message: string): Outcome {
    return {
      message,
      snapshot: {
        ...snapshot,
        checkpoint: Math.min(snapshot.checkpoint + 1, Number.MAX_SAFE_INTEGER),
        progress: next,
      },
    }
  }

  switch (action.type) {
    case 'advance': {
      if (progress.stage !== 'solved') return { message: 'Solve the puzzle to continue.' }
      const next = sequence.next(zone.id)!
      return { message: 'Progress saved.', snapshot: { zoneId: next.id, checkpoint: 0 } }
    }
    case 'hint': {
      const hint = puzzle.hints[progress.hints]
      if (progress.stage === 'solved' || hint === undefined) return { message: 'There are no more hints.' }
      return commit({ ...progress, hints: progress.hints + 1 }, '')
    }
    case 'inspect': {
      const hotspot = zone.hotspots.find(hotspot => hotspot.id === action.hotspotId)
      if (!hotspot) return { message: 'That hotspot is unavailable.' }
      if (hotspot.id === puzzle.pickup && progress.stage === 'searching') {
        return commit({ ...progress, stage: 'carrying' }, `Picked up: ${puzzle.item}.`)
      }
      return { message: hotspot.id === puzzle.target && progress.stage === 'solved' ? puzzle.solved : hotspot.description }
    }
    case 'use': {
      if (progress.stage !== 'carrying') return { message: 'There is no item to use.' }
      if (action.hotspotId !== puzzle.target) return { message: 'The item doesn’t fit here.' }
      return commit({ ...progress, stage: 'solved' }, 'Puzzle solved.')
    }
  }
}
