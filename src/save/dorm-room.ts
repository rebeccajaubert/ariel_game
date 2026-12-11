import { afterDormViews, saladBitesRequired, corridorDialogue, isSceneConversationId, sceneConversation, sceneConversationIds, tunnelDialogue, gaveCakeToFlo, type TunnelBeat, type CorridorBeat, type SceneConversationId } from '../content/after-dorm'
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
  corridorBeat?: CorridorBeat
  sceneDialogue?: { character: SceneConversationId; beat: string }
  hallRecapContinued?: boolean
  hallLetterOpened?: boolean
  completedConversations?: SceneConversationId[]
  challenges?: SceneConversationId[]
  saladBitesTaken?: number
  pongCups?: number[]
  tunnelBeat?: TunnelBeat
  partyBeat?: number
  shortFilmOpened?: boolean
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
  const rawInventory = record.inventory ?? []
  if (!Array.isArray(rawInventory)) throw new Error('Inventaire invalide.')
  const savedInventory = rawInventory.filter(item => item !== 'ticket' && item !== 'pick' && item !== 'coordinates' && item !== 'badge')
  if (!savedInventory.every(isItemId)) throw new Error('Inventaire invalide.')
  const scene = afterDormViews.find(scene => scene === record.view)
  const inventory = scene ? savedInventory.filter(item => item !== 'lockbox') : [...savedInventory]
  const foundBox = record.view === 'box' || record.view === 'boxCode' || boxLine > 0 || record.boxUnlocked === true
  if (!scene && foundBox && !inventory.includes('lockbox')) inventory.push('lockbox')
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
  const corridorBeat = corridorDialogue.find(beat => beat.id === record.corridorBeat)?.id
  const dialogue = asRecord(record.sceneDialogue)
  const character = dialogue?.character
  const sceneBeat = character === 'amin' && dialogue?.beat === 'key' ? 'tunnels' : dialogue?.beat
  const challenges = Array.isArray(record.challenges)
    ? [...new Set(record.challenges.filter(isSceneConversationId))] : []
  const tunnelBeat = tunnelDialogue.find(beat => beat.id === record.tunnelBeat)?.id
  if (!gaveCakeToFlo(tunnelBeat) && challenges.includes('erwan') && !inventory.includes('cake')) inventory.push('cake')
  if ((challenges.includes('amin') || rawInventory.includes('coordinates')) && !inventory.includes('accessKey')) inventory.push('accessKey')
  const sceneDialogue = scene && isSceneConversationId(character)
    && sceneConversationIds[scene].some(id => id === character)
    && typeof sceneBeat === 'string' && sceneConversation(character, challenges.includes(character))?.some(beat => beat.id === sceneBeat)
    ? { character, beat: sceneBeat } : undefined
  const completedConversations = Array.isArray(record.completedConversations)
    ? [...new Set(record.completedConversations.filter(isSceneConversationId))].filter(id => challenges.includes(id)) : []
  if (challenges.includes('salva') && !completedConversations.includes('salva')) completedConversations.push('salva')
  const pongCups = Array.isArray(record.pongCups)
    ? [...new Set(record.pongCups.filter(cup => Number.isInteger(cup) && cup >= 0 && cup < 3))] : []
  const partyBeat = typeof record.partyBeat === 'number' && Number.isInteger(record.partyBeat)
    && record.partyBeat >= 0 ? record.partyBeat : 0
  return { version: 1, corridorBeat, sceneDialogue, hallRecapContinued: record.hallRecapContinued === true,
    hallLetterOpened: record.hallLetterOpened === true, completedConversations, challenges,
    saladBitesTaken: typeof record.saladBitesTaken === 'number' && Number.isInteger(record.saladBitesTaken)
      && record.saladBitesTaken >= 0 && record.saladBitesTaken < saladBitesRequired ? record.saladBitesTaken : 0,
    pongCups, tunnelBeat, partyBeat,
    shortFilmOpened: record.shortFilmOpened === true || record.shortFilmFinished === true,
    notebookSeen: record.notebookSeen === true || view === 'notebook', heartSeen: record.heartSeen === true || view === 'heart', differencesFound: [...new Set(differencesFound)], ballInflated: record.ballInflated === true, boxUnlocked: record.boxUnlocked === true, inventoryTutorialSeen: record.inventoryTutorialSeen === true, inventory: [...new Set(inventory)], step: record.step as DormStep, view, boxLine, outfit: readOutfit(record.outfit) }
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
