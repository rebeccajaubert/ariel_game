import { afterDormViews } from '../content/after-dorm'
import { isItemId, type ItemId } from '../content/items'
import { dormBox, dormDialogue, type DormStep } from '../content/dorm-room'
import { readOutfit, type Outfit } from '../content/wardrobe'
import { differences } from '../content/seven-differences'
import { asRecord } from './snapshot'
import { openSaveStore } from './store'

const views = ['room', 'deskClosed', 'desk', 'box', 'boxCode', 'middleDrawer', 'bottomDrawer', 'notebook', 'deskFrames', 'bedFrames', 'heart', 'ball', 'radiator', 'rug', 'laptopHome', 'laptopMail', 'laptopDocs', 'jacket', 'boardGame', 'sevenDifferences', ...afterDormViews] as const
type DormView = typeof views[number]

export interface DormProgress {
  version: 1
  step: DormStep
  view: DormView
  boxLine: number
  inventory: ItemId[]
  inventoryTutorialSeen?: boolean
  notebookSeen?: boolean
  heartSeen?: boolean
  ballInflated?: boolean
  boxUnlocked?: boolean
  differencesFound?: number[]
  outfit: Outfit
}

export function newDormProgress(): DormProgress {
  return { version: 1, step: 'dressing', view: 'room', boxLine: 0, inventory: [], outfit: {} }
}

function readProgress(value: unknown): DormProgress {
  if (value === undefined) return newDormProgress()
  const record = asRecord(value)
  const boxLine = record?.boxLine === undefined ? 0 : record.boxLine
  if (record?.version !== 1 || typeof record.step !== 'string' || !Object.hasOwn(dormDialogue, record.step)
      || (record.inventoryTutorialSeen !== undefined && typeof record.inventoryTutorialSeen !== 'boolean')
      || (record.ballInflated !== undefined && typeof record.ballInflated !== 'boolean')
      || (record.boxUnlocked !== undefined && typeof record.boxUnlocked !== 'boolean')
      || typeof boxLine !== 'number' || !Number.isInteger(boxLine) || boxLine < 0 || boxLine >= dormBox.dialogue.length
      || !views.some(view => view === record.view)
      || (record.view !== 'room' && record.step !== 'foundBox' && !(record.step === 'searching' && record.view !== 'desk' && record.view !== 'box' && record.view !== 'boxCode'))) {
    throw new Error('Sauvegarde de la chambre invalide.')
  }
  const savedInventory = record.inventory ?? []
  if (!Array.isArray(savedInventory) || !savedInventory.every(isItemId)) throw new Error('Inventaire invalide.')
  const inventory = [...savedInventory]
  const foundBox = record.view === 'box' || record.view === 'boxCode' || boxLine > 0 || record.boxUnlocked === true
  if (foundBox && !inventory.includes('lockbox')) inventory.push('lockbox')
  if ((record.notebookSeen !== undefined && typeof record.notebookSeen !== 'boolean')
      || (record.heartSeen !== undefined && typeof record.heartSeen !== 'boolean')) throw new Error('Indices invalides.')
  if ((record.view === 'ball' || record.ballInflated) && !inventory.includes('ball')) inventory.push('ball')
  const differencesFound = record.differencesFound ?? []
  if (!Array.isArray(differencesFound) || !differencesFound.every(index =>
    Number.isInteger(index) && index >= 0 && index < differences.length)) {
    throw new Error('Progression des 7 différences invalide.')
  }
  let view = record.view as DormView
  if (view === 'bottomDrawer' && inventory.includes('flashlight')) view = 'deskClosed'
  if (view === 'rug' && inventory.includes('joint')) view = 'room'
  return { version: 1, notebookSeen: record.notebookSeen === true || view === 'notebook', heartSeen: record.heartSeen === true || view === 'heart', differencesFound: [...new Set(differencesFound)], ballInflated: record.ballInflated === true, boxUnlocked: record.boxUnlocked === true, inventoryTutorialSeen: record.inventoryTutorialSeen === true, inventory: [...new Set(inventory)], step: record.step as DormStep, view, boxLine, outfit: readOutfit(record.outfit) }
}

export async function openDormSave(mode: 'game' | 'dev' = 'game') {
  const saveKey = mode === 'dev' ? 'dorm-room-dev' : 'dorm-room'
  const store = await openSaveStore()
  const { revision: initialRevision, value } = await store.readRecord(saveKey)
  let revision = initialRevision
  return {
    initial: readProgress(value),
    async write(progress: DormProgress) {
      revision = await store.writeRecord(saveKey, progress, revision)
    },
  }
}
