import type { ZoneSequence } from '../content/sequence'
import { migrateSnapshot, saveSchema, unavailableProgress, type Snapshot } from './snapshot'
import type { SaveStore } from './store'

const gameId = 'docteur-offenstat'
const envelopeVersion = 1
const utf8 = new TextEncoder()

function checksum(payload: string) {
  const hash = utf8.encode(payload).reduce(
    (hash, byte) => Math.imul(hash ^ byte, 0x01000193) >>> 0, 0x811c9dc5,
  )
  return hash.toString(16).padStart(8, '0')
}

function base64url(bytes: Uint8Array) {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function encodeSave(snapshot: Snapshot) {
  const payload = JSON.stringify([gameId, envelopeVersion, saveSchema, migrateSnapshot(saveSchema, snapshot)])
  return base64url(utf8.encode(`${payload}.${checksum(payload)}`))
}

export function decodeSave(text: string): Snapshot {
  const code = text.trim()
  if (!/^[A-Za-z0-9_-]+$/.test(code)) throw new Error('Invalid save code.')
  let envelope: unknown
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0))
    if (base64url(bytes) !== code) throw new Error()
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    const separator = decoded.lastIndexOf('.')
    if (separator < 0) throw new Error()
    const payload = decoded.slice(0, separator)
    if (checksum(payload) !== decoded.slice(separator + 1)) throw new Error()
    envelope = JSON.parse(payload)
  } catch {
    throw new Error('Invalid save code. Copy the entire code and try again.')
  }
  if (!Array.isArray(envelope) || envelope.length !== 4 || envelope[0] !== gameId) {
    throw new Error('This code is for a different game or uses an unknown format.')
  }
  if (envelope[1] !== envelopeVersion) throw new Error('Unsupported save code version.')
  return migrateSnapshot(envelope[2], envelope[3])
}

export async function importSave(text: string, store: SaveStore, sequence: ZoneSequence, revision: number) {
  const snapshot = decodeSave(text)
  const reason = unavailableProgress(sequence, snapshot)
  if (reason) throw new Error(reason)
  return { snapshot, revision: await store.write(snapshot, revision) }
}
