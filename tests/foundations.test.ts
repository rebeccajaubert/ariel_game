import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSequence, sequence } from '../src/content/sequence'
import { decodeSave, encodeSave, importSave } from '../src/save/code'
import { openSaveStore } from '../src/save/store'

import archive from '../src/content/zones/archive.json'
import atrium from '../src/content/zones/atrium.json'
import reveal from '../src/content/zones/reveal.json'

const definitions = [atrium, archive, reveal]
const snapshot = { zoneId: 'archive', checkpoint: 2 }
const legacy = { schema: 1, snapshot: { zoneId: 'archive', step: 2 } }

afterEach(() => vi.restoreAllMocks())

describe('zone sequence', () => {
  it('uses data order and keeps the saved zone ID after reordering', async () => {
    const store = await openSaveStore(new IDBFactory())
    await store.write(snapshot, 0)
    const reordered = createSequence(['archive', 'atrium', 'reveal'], definitions)
    expect(reordered.first.id).toBe('archive')
    expect(reordered.next('archive')?.id).toBe('atrium')
    expect(await store.read(reordered)).toMatchObject({ kind: 'ready', snapshot })
    store.close()
  })

  it('preserves a save whose zone was removed and supports exporting it for recovery', async () => {
    const store = await openSaveStore(new IDBFactory())
    await store.write(snapshot, 0)
    const reduced = createSequence(['atrium', 'reveal'], definitions)
    expect(reduced.next('atrium')?.id).toBe('reveal')
    expect(reduced.next('reveal')).toBeUndefined()
    expect(await store.read(reduced)).toMatchObject({ kind: 'recovery', snapshot, revision: 1 })
    expect(await store.read(sequence)).toMatchObject({ kind: 'ready', snapshot, revision: 1 })
    store.close()
  })

  it.each([
    [[], /playable/i],
    [['atrium'], /reveal/i],
    [['reveal'], /playable/i],
    [['reveal', 'atrium'], /reveal/i],
    [['atrium', 'reveal', 'reveal'], /duplicate/i],
    [['atrium', 'unknown', 'reveal'], /unknown/i],
  ])('rejects invalid sequence %j', (order, error) => {
    expect(() => createSequence(order, definitions)).toThrow(error)
  })

  it('requires cross-zone dependencies to be present and earlier', () => {
    const dependent = [...definitions.slice(0, 1), { ...definitions[1], requires: ['atrium'] }, definitions[2]]
    expect(() => createSequence(['archive', 'atrium', 'reveal'], dependent)).toThrow(/requires atrium/i)
    expect(() => createSequence(['archive', 'reveal'], dependent)).toThrow(/requires atrium/i)
    expect(() => createSequence(['atrium', 'archive', 'reveal'], dependent)).not.toThrow()
  })

  it('rejects duplicate or invalid definitions', () => {
    expect(() => createSequence(['atrium', 'reveal'], [...definitions, definitions[0]])).toThrow(/duplicate/i)
    expect(() => createSequence(['atrium', 'reveal'], [...definitions, { id: 'extra', kind: 'other' }])).toThrow(/definition/i)
  })
})

describe('IndexedDB saves', () => {
  it('provides fresh defaults and round-trips through a new connection', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    expect(await store.read(sequence)).toEqual({
      kind: 'ready', revision: 0, snapshot: { zoneId: 'atrium', checkpoint: 0 },
    })
    expect(await store.write(snapshot, 0)).toBe(1)
    store.close()
    const reopened = await openSaveStore(factory)
    expect(await reopened.read(sequence)).toEqual({ kind: 'ready', snapshot, revision: 1 })
    reopened.close()
  })

  it('orders overlapping writes and rejects a stale writer from another connection', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    const other = await openSaveStore(factory)
    const second = { ...snapshot, checkpoint: 3 }
    await expect(Promise.all([store.write(snapshot, 0), store.write(second, 1)])).resolves.toEqual([1, 2])
    await expect(other.write(snapshot, 1)).rejects.toThrow(/another window/i)
    expect(await other.read(sequence)).toEqual({ kind: 'ready', snapshot: second, revision: 2 })
    store.close()
    other.close()
  })

  it('waits for transaction completion and preserves the last commit after an abort', async () => {
    const store = await openSaveStore(new IDBFactory())
    await store.write(snapshot, 0)
    const put = IDBObjectStore.prototype.put
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
      const request = put.call(this, value, key)
      request.addEventListener('success', () => this.transaction.abort())
      return request
    })
    await expect(store.write({ ...snapshot, checkpoint: 3 }, 1)).rejects.toThrow()
    expect(await store.read(sequence)).toEqual({ kind: 'ready', snapshot, revision: 1 })
    await expect(store.write({ ...snapshot, checkpoint: 4 }, 1)).resolves.toBe(2)
    store.close()
  })

  it('migrates a legacy snapshot on load and preserves it until the next explicit write', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    await seed(factory, { revision: 4, ...legacy })
    expect(await store.read(sequence)).toEqual({ kind: 'ready', snapshot, revision: 4 })
    expect(await seed(factory)).toEqual({ revision: 4, ...legacy })
    await store.write(snapshot, 4)
    expect(await seed(factory)).toEqual({ revision: 5, schema: 3, snapshot })
    store.close()
  })

  it('keeps a Phase 0 save at its original zone and checkpoint on load and import', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    const phaseZero = { schema: 2, revision: 3, snapshot }
    await seed(factory, phaseZero)
    expect(await store.read(sequence)).toEqual({ kind: 'ready', revision: 3, snapshot })
    expect(await seed(factory)).toEqual(phaseZero)
    const code = makeCode(['docteur-offenstat', 1, 2, snapshot])
    await importSave(code, store, sequence, 3)
    expect(await seed(factory)).toEqual({ schema: 3, revision: 4, snapshot })
    store.close()
  })

  it('preserves an unsupported stored schema and allows explicit recovery by import', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    const future = { ...legacy, schema: 99, revision: 4 }
    await seed(factory, future)
    expect(await store.read(sequence)).toMatchObject({ kind: 'recovery', revision: 4 })
    expect(await seed(factory)).toEqual(future)
    await importSave(encodeSave(snapshot), store, sequence, 4)
    expect(await store.read(sequence)).toEqual({ kind: 'ready', snapshot, revision: 5 })
    store.close()
  })
})

describe('portable saves', () => {
  it('round-trips one unpadded Base64URL string under the size target into fresh storage', async () => {
    const code = encodeSave(snapshot)
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(code.length).toBeLessThanOrEqual(512)
    expect(decodeSave(code)).toEqual(snapshot)
    const store = await openSaveStore(new IDBFactory())
    await importSave(` \n${code}\n `, store, sequence, 0)
    expect(await store.read(sequence)).toMatchObject({ kind: 'ready', snapshot })
    store.close()
  })

  it('migrates a schema-one code and saves it in the current format', async () => {
    const code = makeCode(['docteur-offenstat', 1, 1, legacy.snapshot])
    const factory = new IDBFactory()
    const store = await openSaveStore(factory)
    await importSave(code, store, sequence, 0)
    expect(await seed(factory)).toEqual({ revision: 1, schema: 3, snapshot })
    store.close()
  })

  it('rejects malformed, corrupted, incompatible and removed-zone codes without changing progress', async () => {
    const store = await openSaveStore(new IDBFactory())
    await store.write(snapshot, 0)
    const valid = encodeSave(snapshot)
    const invalid = [
      '',
      'invalid+encoding',
      valid + '=',
      (valid[0] === 'A' ? 'B' : 'A') + valid.slice(1),
      makeCode(['another-game', 1, 2, snapshot]),
      makeCode(['docteur-offenstat', 3, 2, snapshot]),
      makeCode(['docteur-offenstat', 1, 99, snapshot]),
      makeCode(['docteur-offenstat', 1, 2, { ...snapshot, checkpoint: -1 }]),
      makeCode(['docteur-offenstat', 1, 2, { zoneId: 'removed', checkpoint: 0 }]),
    ]
    for (const code of invalid) {
      await expect(importSave(code, store, sequence, 1)).rejects.toThrow()
      expect(await store.read(sequence)).toEqual({ kind: 'ready', snapshot, revision: 1 })
    }
    store.close()
  })
})

function makeCode(envelope: unknown) {
  const payload = JSON.stringify(envelope)
  const checksum = new TextEncoder().encode(payload).reduce(
    (hash, byte) => Math.imul(hash ^ byte, 0x01000193) >>> 0, 0x811c9dc5,
  )
  return Buffer.from(`${payload}.${checksum.toString(16).padStart(8, '0')}`).toString('base64url')
}

async function seed(factory: IDBFactory, value?: unknown) {
  return new Promise<unknown>((resolve, reject) => {
    const open = factory.open('docteur-offenstat', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const database = open.result
      const transaction = database.transaction('saves', value === undefined ? 'readonly' : 'readwrite')
      const saves = transaction.objectStore('saves')
      const request = value === undefined ? saves.get('current') : saves.put(value, 'current')
      transaction.onabort = () => { database.close(); reject(transaction.error) }
      transaction.oncomplete = () => { database.close(); resolve(request.result) }
    }
  })
}
