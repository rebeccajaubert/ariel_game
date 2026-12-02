import type { ZoneSequence } from '../content/sequence'

export interface PuzzleProgress {
  puzzleId: string
  stage: 'searching' | 'carrying' | 'solved'
  hints: number
}

export interface Snapshot {
  zoneId: string
  checkpoint: number
  progress?: PuzzleProgress
}

export const saveSchema = 3

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

export function migrateSnapshot(schema: unknown, value: unknown): Snapshot {
  if (schema !== 1 && schema !== 2 && schema !== saveSchema) throw new Error('Unsupported save schema.')
  const record = asRecord(value)
  const zoneId = record?.zoneId
  const checkpoint = schema === 1 ? record?.step : record?.checkpoint
  if (typeof zoneId !== 'string' || !/^[a-z][a-z0-9-]*$/.test(zoneId)
      || typeof checkpoint !== 'number' || !Number.isSafeInteger(checkpoint) || checkpoint < 0) {
    throw new Error('Invalid zone or checkpoint in the save.')
  }
  const snapshot: Snapshot = { zoneId, checkpoint }
  if (schema !== saveSchema || record?.progress === undefined) return snapshot

  const progress = asRecord(record.progress)
  const { puzzleId, stage, hints } = progress ?? {}
  if (typeof puzzleId !== 'string' || !/^[a-z][a-z0-9-]*$/.test(puzzleId)
      || (stage !== 'searching' && stage !== 'carrying' && stage !== 'solved')
      || typeof hints !== 'number' || !Number.isSafeInteger(hints) || hints < 0) {
    throw new Error('Invalid puzzle progress in the save.')
  }
  return { ...snapshot, progress: { puzzleId, stage, hints } }
}

export function unavailableProgress(sequence: ZoneSequence, snapshot: Snapshot): string | undefined {
  const zone = sequence.get(snapshot.zoneId)
  if (!zone) return `The saved zone “${snapshot.zoneId}” is unavailable.`
  const progress = snapshot.progress
  if (!progress) return
  if (zone.kind !== 'playable' || zone.puzzle.id !== progress.puzzleId) {
    return `The saved puzzle “${progress.puzzleId}” is unavailable.`
  }
  if (progress.hints > zone.puzzle.hints.length) return 'The saved hint sequence is unavailable.'
}
