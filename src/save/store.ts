import type { ZoneSequence } from '../content/sequence'
import { asRecord, migrateSnapshot, saveSchema, unavailableProgress, type Snapshot } from './snapshot'

export type SaveState =
  | { kind: 'ready'; revision: number; snapshot: Snapshot }
  | { kind: 'recovery'; revision: number; snapshot?: Snapshot; reason: string }

const storeName = 'saves'
const current = 'current'

function revisionOf(record: Record<string, unknown> | undefined) {
  const revision = record?.revision
  return typeof revision === 'number' && Number.isSafeInteger(revision) && revision > 0 ? revision : 0
}

export function openSaveStore(factory: IDBFactory = indexedDB): Promise<SaveStore> {
  return new Promise((resolve, reject) => {
    const request = factory.open('docteur-offenstat', 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new Error('Close other windows of the game, then reload.'))
    }
    request.onsuccess = () => {
      const db = request.result
      if (blocked) {
        db.close()
        return
      }
      db.onversionchange = () => db.close()
      resolve(createStore(db))
    }
  })
}

export type SaveStore = ReturnType<typeof createStore>

function createStore(db: IDBDatabase) {
  return {
    readRecord(key: string): Promise<{ revision: number; value: unknown }> {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName)
        const request = transaction.objectStore(storeName).get(key)
        transaction.onabort = () => reject(transaction.error ?? new Error('Save read aborted.'))
        transaction.oncomplete = () => {
          const record = asRecord(request.result)
          const revision = revisionOf(record)
          if (request.result !== undefined && (!revision || record?.snapshot === undefined)) {
            reject(new Error('Invalid save record.'))
            return
          }
          resolve({ revision, value: record?.snapshot })
        }
      })
    },

    read(sequence: ZoneSequence): Promise<SaveState> {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName)
        const request = transaction.objectStore(storeName).get(current)
        transaction.onabort = () => reject(transaction.error ?? new Error('Save read aborted.'))
        transaction.oncomplete = () => {
          if (request.result === undefined) {
            resolve({ kind: 'ready', revision: 0, snapshot: { zoneId: sequence.first.id, checkpoint: 0 } })
            return
          }

          const record = asRecord(request.result)
          const revision = revisionOf(record)
          let snapshot: Snapshot
          try {
            snapshot = migrateSnapshot(record?.schema, record?.snapshot)
          } catch {
            resolve({ kind: 'recovery', revision, reason: 'The stored save format could not be read.' })
            return
          }
          const reason = unavailableProgress(sequence, snapshot)
          if (reason) {
            resolve({ kind: 'recovery', revision, snapshot, reason })
            return
          }
          resolve({ kind: 'ready', snapshot, revision })
        }
      })
    },

    async write(snapshot: Snapshot, expectedRevision: number): Promise<number> {
      return commit(current, migrateSnapshot(saveSchema, snapshot), expectedRevision, saveSchema)
    },

    writeRecord(key: string, value: unknown, expectedRevision: number): Promise<number> {
      return commit(key, value, expectedRevision)
    },

    close() {
      db.close()
    },
  }

  function commit(key: string, snapshot: unknown, expectedRevision: number, schema?: number): Promise<number> {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite', { durability: 'strict' })
      const store = transaction.objectStore(storeName)
      const request = store.get(key)
      const nextRevision = expectedRevision + 1
      let failure: unknown
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Save write aborted.'))
      transaction.oncomplete = () => resolve(nextRevision)
      request.onsuccess = () => {
        try {
          if (revisionOf(asRecord(request.result)) !== expectedRevision) {
            throw new Error('The save changed in another window. Reload and try again.')
          }
          if (!Number.isSafeInteger(nextRevision)) throw new Error('The save revision limit was reached.')
          store.put({ schema, revision: nextRevision, snapshot }, key)
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
    })
  }
}
