import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { expect, it, vi } from 'vitest'
import { createSequence, sequence } from '../src/content/sequence'
import archive from '../src/content/zones/archive.json'
import atrium from '../src/content/zones/atrium.json'
import reveal from '../src/content/zones/reveal.json'
import { applyAction } from '../src/game/model'
import { encodeSave, importSave } from '../src/save/code'
import type { Snapshot } from '../src/save/snapshot'
import { openSaveStore } from '../src/save/store'

const start = { zoneId: 'atrium', checkpoint: 0 }
const collect = { type: 'inspect', hotspotId: 'bench' } as const
const solve = { type: 'use', hotspotId: 'panel' } as const
const advance = { type: 'advance' } as const
const hint = { type: 'hint' } as const

it('inspects hotspots and lets the player recover from mistargets without duplicating or losing the item', () => {
  expect(applyAction(sequence, start, { type: 'inspect', hotspotId: 'panel' }))
    .toEqual({ message: expect.stringMatching(/slot/i) })
  expect(applyAction(sequence, start, solve).snapshot).toBeUndefined()
  expect(applyAction(sequence, start, advance).snapshot).toBeUndefined()

  const carrying = applyAction(sequence, start, collect).snapshot!
  expect(carrying).toMatchObject({ checkpoint: 1, progress: { stage: 'carrying' } })
  expect(applyAction(sequence, carrying, collect).snapshot).toBeUndefined()
  const wrong = applyAction(sequence, carrying, { type: 'use', hotspotId: 'bench' })
  expect(wrong).toEqual({ message: expect.stringMatching(/doesn’t fit/i) })
  expect(carrying.progress?.stage).toBe('carrying')

  const solved = applyAction(sequence, carrying, solve).snapshot!
  expect(solved.progress?.stage).toBe('solved')
  expect(applyAction(sequence, solved, collect).snapshot).toBeUndefined()
  expect(applyAction(sequence, solved, solve).snapshot).toBeUndefined()
})

it('reveals authored hints in order, preserves the last hint, and leaves the puzzle playable', () => {
  const first = applyAction(sequence, start, hint).snapshot!
  const second = applyAction(sequence, first, hint).snapshot!
  expect(first.progress?.hints).toBe(1)
  expect(second.progress?.hints).toBe(2)
  expect(applyAction(sequence, second, hint).snapshot).toBeUndefined()
  const carrying = applyAction(sequence, second, collect).snapshot!
  expect(applyAction(sequence, carrying, solve).snapshot?.progress).toMatchObject({ stage: 'solved', hints: 2 })
})

it('clears local inventory on transition and uses content order with a terminal reveal', () => {
  const solved = applyAction(sequence, applyAction(sequence, start, collect).snapshot!, solve).snapshot!
  const inArchive = applyAction(sequence, solved, advance).snapshot!
  expect(inArchive).toEqual({ zoneId: 'archive', checkpoint: 0 })
  expect(applyAction(sequence, inArchive, advance).snapshot).toBeUndefined()

  const carrying = applyAction(sequence, inArchive, { type: 'inspect', hotspotId: 'drawer' }).snapshot!
  const done = applyAction(sequence, carrying, { type: 'use', hotspotId: 'cabinet' }).snapshot!
  const ending = applyAction(sequence, done, advance).snapshot!
  expect(ending).toEqual({ zoneId: 'reveal', checkpoint: 0 })
  expect(applyAction(sequence, ending, advance).snapshot).toBeUndefined()

  const reordered = createSequence(['archive', 'atrium', 'reveal'], [archive, atrium, reveal])
  expect(applyAction(reordered, done, advance).snapshot).toEqual(start)
  expect(applyAction(reordered, solved, advance).snapshot).toEqual(ending)
})

it('rejects an unreachable puzzle and a pickup that doubles as its own target', () => {
  for (const target of ['missing', 'bench']) {
    const broken = { ...atrium, puzzle: { ...atrium.puzzle, target } }
    expect(() => createSequence(['atrium', 'reveal'], [broken, reveal])).toThrow(/puzzle/i)
  }
})

it('can solve a migrated checkpoint at the numeric limit', () => {
  const old = { ...start, checkpoint: Number.MAX_SAFE_INTEGER }
  const carrying = applyAction(sequence, old, collect).snapshot!
  expect(carrying.checkpoint).toBe(old.checkpoint)
  expect(applyAction(sequence, carrying, solve).snapshot?.progress?.stage).toBe('solved')
})

it('preserves a held item and hint after an aborted solve, then retries across a fresh connection', async () => {
  const factory = new IDBFactory()
  const store = await openSaveStore(factory)
  const carrying = applyAction(sequence, applyAction(sequence, start, hint).snapshot!, collect).snapshot!
  const solved = applyAction(sequence, carrying, solve).snapshot!
  await store.write(carrying, 0)
  const put = IDBObjectStore.prototype.put
  const spy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
    const request = put.call(this, value, key)
    request.addEventListener('success', () => this.transaction.abort())
    return request
  })
  try {
    await expect(store.write(solved, 1)).rejects.toThrow()
  } finally {
    spy.mockRestore()
    store.close()
  }
  const reopened = await openSaveStore(factory)
  expect(await reopened.read(sequence)).toEqual({ kind: 'ready', revision: 1, snapshot: carrying })
  await expect(reopened.write(solved, 1)).resolves.toBe(2)
  expect(await reopened.read(sequence)).toEqual({ kind: 'ready', revision: 2, snapshot: solved })
  reopened.close()
})

it('keeps progress recoverable when a puzzle reference is removed and rejects incompatible imports', async () => {
  const store = await openSaveStore(new IDBFactory())
  const carrying = applyAction(sequence, start, collect).snapshot!
  await store.write(carrying, 0)
  const changed = createSequence(['atrium', 'reveal'], [
    { ...atrium, puzzle: { ...atrium.puzzle, id: 'different-puzzle' } }, reveal,
  ])
  expect(await store.read(changed)).toMatchObject({ kind: 'recovery', revision: 1, snapshot: carrying })
  await expect(importSave(encodeSave(carrying), store, changed, 1)).rejects.toThrow(/puzzle/i)
  const impossible: Snapshot = { ...carrying, progress: { ...carrying.progress!, hints: 99 } }
  await expect(importSave(encodeSave(impossible), store, sequence, 1)).rejects.toThrow(/hint/i)
  expect(await store.read(sequence)).toEqual({ kind: 'ready', revision: 1, snapshot: carrying })
  store.close()
})
