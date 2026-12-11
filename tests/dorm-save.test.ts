import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, it, vi } from 'vitest'
import { newDormProgress, openDormSave } from '../src/save/dorm-room'
import { openSaveStore } from '../src/save/store'

afterEach(() => vi.unstubAllGlobals())

it('keeps credit for the short film in saves that required finishing it', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', { ...newDormProgress(), shortFilmFinished: true }, 0)
  expect((await openDormSave()).initial.shortFilmOpened).toBe(true)
})

it.each([
  ['ball', false, ['flashlight', 'ball']],
  ['room', true, ['flashlight', 'ball']],
  ['room', false, ['flashlight']],
])('restores a legacy save in %s with inflation %s', async (view, ballInflated, expected) => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'searching', view, ballInflated, inventory: ['flashlight'],
  }, 0)
  const save = await openDormSave()
  expect(save.initial.inventory).toEqual(expected)
  await save.write(save.initial)
  expect((await openDormSave()).initial.inventory).toEqual(expected)
})

it('restores a missing lockbox when the save records its inspection', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view: 'room', boxLine: 1, inventory: ['joint'],
  }, 0)
  const save = await openDormSave()
  expect(save.initial.inventory).toEqual(['joint', 'lockbox'])
  await save.write(save.initial)
  expect((await openDormSave()).initial.inventory).toEqual(['joint', 'lockbox'])
})

it('retires the lockbox from older Corridor saves while keeping the football and dialogue', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view: 'corridor', boxUnlocked: true, ballInflated: true, inventory: ['lockbox', 'ball'],
  }, 0)
  const save = await openDormSave()
  expect(save.initial).toMatchObject({ view: 'corridor', boxUnlocked: true, ballInflated: true, inventory: ['ball'] })
  expect(save.initial.corridorBeat).toBeUndefined()
  await save.write({ ...save.initial, corridorBeat: 'locked-in' })
  expect((await openDormSave()).initial.corridorBeat).toBe('locked-in')
})

it('resumes an in-progress Hallway conversation without losing finished witnesses or the flashlight', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const save = await openDormSave()
  const progress = {
    ...save.initial, step: 'foundBox', view: 'hallway', boxUnlocked: true,
    inventory: ['lockbox', 'flashlight'],
    sceneDialogue: { character: 'adri', beat: 'hood' },
    completedConversations: ['aurel', 'amaury'],
    challenges: ['aurel', 'amaury', 'adri'],
  } as const
  await save.write({ ...progress, inventory: [...progress.inventory], completedConversations: [...progress.completedConversations], challenges: [...progress.challenges] })
  expect((await openDormSave()).initial).toMatchObject({ ...progress, inventory: ['flashlight'] })
})

it('preserves a legacy studio checkpoint and ignores a stale scene dialogue', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view: 'recordingStudio',
    sceneDialogue: { character: 'maya', beat: 'message' }, completedConversations: ['maya', 'removed', 'maya'],
  }, 0)
  const { initial } = await openDormSave()
  expect(initial.view).toBe('recordingStudio')
  expect(initial.sceneDialogue).toBeUndefined()
  expect(initial.completedConversations).toEqual([])
})

it.each([
  ['campusBar', 'ticket'],
  ['recordingStudio', 'pick'],
  ['reveal', 'badge'],
])('preserves the %s checkpoint and other items when removing %s', async (view, item) => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view, inventory: ['cake', item, 'flashlight'],
  }, 0)
  const save = await openDormSave()
  expect(save.initial).toMatchObject({ view, inventory: ['cake', 'flashlight'] })
  await save.write(save.initial)
  expect((await openDormSave()).initial).toEqual(save.initial)
})

it('unlocks the studio for older saves that won beer pong before advancing Salva’s testimony', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view: 'campusBar', challenges: ['salva'],
    sceneDialogue: { character: 'salva', beat: 'studio' },
  }, 0)
  expect((await openDormSave()).initial).toMatchObject({
    view: 'campusBar', completedConversations: ['salva'],
    sceneDialogue: { character: 'salva', beat: 'studio' },
  })
})

it('restores the technical access key in older saves with Amin’s challenge complete', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  const store = await openSaveStore()
  await store.writeRecord('dorm-room', {
    ...newDormProgress(), step: 'foundBox', view: 'recordingStudio', challenges: ['amin'],
    completedConversations: ['amin'], inventory: ['coordinates'],
    sceneDialogue: { character: 'amin', beat: 'route' },
  }, 0)
  expect((await openDormSave()).initial).toMatchObject({
    view: 'recordingStudio', inventory: ['accessKey'],
    completedConversations: ['amin'], sceneDialogue: { character: 'amin', beat: 'route' },
  })
})
