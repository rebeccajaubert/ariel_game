import { expect, it } from 'vitest'
import { normalizeAnswer, acceptsVerse, foundItemIds, happiness } from '../src/game/treasure-hunt'
import { newDormProgress } from '../src/save/dorm-room'
import { requiredDifferences } from '../src/content/seven-differences'

it('accepts French articles and counts distinct words regardless of capitalization', () => {
  expect(normalizeAnswer('  UNE CÂRTE ! ')).toBe('carte')
  expect(normalizeAnswer('carte routière')).toBe('carte routiere')
  expect(acceptsVerse('A a a a a a a a a a a a a a a a')).toBe(false)
  expect(acceptsVerse('Ce soir je retrouve tous mes amis dans les tunnels pour une fête pleine de surprises')).toBe(true)
})

it('scores the optional discoveries, a double cake, and a maximum of ten', () => {
  expect(happiness(newDormProgress())).toBe(0)
  expect(happiness({
    ...newDormProgress(), view: 'reveal', boxUnlocked: true, shortFilmFinished: true,
    differencesFound: Array.from({ length: requiredDifferences }, (_, index) => index),
    inventory: ['ball', 'flashlight', 'joint', 'lighter', 'accessKey', 'cake', 'phone', 'usb'],
  })).toBe(10)
})


it('keeps the cake points after giving the slice to Flo', () => {
  expect(happiness({ ...newDormProgress(), tunnelBeat: 'unconscious' })).toBe(2)
})

it('counts collected items once, including the opened box and the cake given to Flo', () => {
  expect(foundItemIds(newDormProgress())).toEqual([])
  const progress = { ...newDormProgress(), boxUnlocked: true, tunnelBeat: 'unconscious' as const }
  expect(foundItemIds(progress)).toEqual(expect.arrayContaining(['lockbox', 'cake']))
  expect(foundItemIds({ ...progress, inventory: ['cake', 'cake', 'lockbox', 'phone'] })).toHaveLength(3)
  expect(foundItemIds({
    ...progress, inventory: ['accessKey', 'phone', 'usb', 'lighter', 'ball', 'joint', 'flashlight', 'glasses'],
  })).toHaveLength(10)
})
