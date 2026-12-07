import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, it, vi } from 'vitest'
import { newDormProgress, openDormSave } from '../src/save/dorm-room'
import { openSaveStore } from '../src/save/store'

afterEach(() => vi.unstubAllGlobals())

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
