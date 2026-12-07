import jointArt from '../../generated-art/dorm-room/rug/jay.jpg.webp'
import flashlightArt from '../../generated-art/dorm-room/desk/items/flashlight.webp'
import boxArt from '../../generated-art/dorm-room/desk/items/box1.webp'

export const items = {
  joint: {
    name: 'Joint roulé',
    image: jointArt,
    description: 'Un joint roulé retrouvé sous le coin du tapis.',
  },
  flashlight: {
    name: 'Lampe torche',
    image: flashlightArt,
    description: 'Une lampe torche, utile pour éclairer un endroit sombre.',
  },
  lockbox: {
    name: 'Boîte verrouillée',
    image: boxArt,
    description: 'Une boîte à combinaison. Trois symboles sont gravés sur le couvercle : une intégrale, un cercle et un cœur.',
  },
}

export type ItemId = keyof typeof items

export function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.hasOwn(items, value)
}
