import order from './zone-sequence.json'

interface Zone {
  id: string
  title: string
  kind: 'playable' | 'reveal'
  requires?: string[]
}

export type ZoneSequence = ReturnType<typeof createSequence>

function isZone(definition: unknown): definition is Zone {
  if (!definition || typeof definition !== 'object') return false
  const { id, title, kind, requires } = definition as Partial<Zone>
  return typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id)
    && typeof title === 'string' && title.trim().length > 0
    && (kind === 'playable' || kind === 'reveal')
    && (requires === undefined || (Array.isArray(requires) && requires.every(id => typeof id === 'string')))
}

export function createSequence(order: unknown, definitions: unknown[]) {
  const byId = new Map<string, Zone>()
  for (const definition of definitions) {
    if (!isZone(definition)) throw new Error('Invalid zone definition.')
    if (byId.has(definition.id)) throw new Error(`Duplicate zone definition: ${definition.id}.`)
    byId.set(definition.id, definition)
  }

  if (!Array.isArray(order)) throw new Error('The zone sequence must be an array.')
  const playable = new Map<string, Zone>()
  const zones = order.map(id => {
    const zone = byId.get(id)
    if (!zone) throw new Error('Unknown zone in the sequence: ' + String(id))
    if (playable.has(id)) throw new Error(`Duplicate zone in the sequence: ${id}.`)
    for (const requirement of zone.requires ?? []) {
      if (!playable.has(requirement)) throw new Error(`${id} requires ${requirement} earlier in the sequence.`)
    }
    playable.set(id, zone)
    return zone
  })

  if (zones.length < 2) throw new Error('Include at least one playable zone followed by the reveal.')
  if (zones.at(-1)?.kind !== 'reveal' || zones.slice(0, -1).some(zone => zone.kind !== 'playable')) {
    throw new Error('The sequence must end with exactly one reveal.')
  }

  return {
    first: zones[0],
    get: (id: string) => playable.get(id),
    next(id: string) {
      const index = zones.findIndex(zone => zone.id === id)
      return index < 0 ? undefined : zones[index + 1]
    },
  }
}

const files = import.meta.glob('./zones/*.json', { eager: true, import: 'default' })
export const sequence = createSequence(order, Object.values(files))
