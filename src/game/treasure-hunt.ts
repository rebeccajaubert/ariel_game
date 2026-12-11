import { gaveCakeToFlo } from '../content/after-dorm'
import { itemIds, type ItemId } from '../content/items'
import { requiredDifferences } from '../content/seven-differences'
import type { DormProgress } from '../save/dorm-room'

export function normalizeAnswer(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim()
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim()
    .replace(/^c'est\s+/, '').replace(/^(?:un|une|le|la)\s+/, '')
}

export function acceptsVerse(text: string) {
  const words = text.toLowerCase().match(/\p{L}+(?:[’'-]\p{L}+)*/gu) ?? []
  return words.length >= 15 && new Set(words.map(word => word.replaceAll('’', "'"))).size >= 10
}

function hasFoundItem(progress: DormProgress, id: ItemId) {
  return progress.inventory.includes(id)
    || (id === 'lockbox' && progress.boxUnlocked === true)
    || (id === 'cake' && gaveCakeToFlo(progress.tunnelBeat))
}

export function foundItemIds(progress: DormProgress) {
  return itemIds.filter(id => hasFoundItem(progress, id))
}

export const collectionActivityIds = ['sevenDifferences', 'shortFilm'] as const
export type CollectionActivityId = typeof collectionActivityIds[number]

export function foundActivityIds(progress: DormProgress) {
  const found: CollectionActivityId[] = []
  if ((progress.differencesFound?.length ?? 0) >= requiredDifferences) found.push('sevenDifferences')
  if (progress.shortFilmOpened) found.push('shortFilm')
  return found
}

export function happiness(progress: DormProgress) {
  return (['ball', 'flashlight', 'lighter', 'joint', 'accessKey', 'lockbox'] as const)
    .filter(id => hasFoundItem(progress, id)).length
    + 2 * Number(hasFoundItem(progress, 'cake'))
    + foundActivityIds(progress).length
}
