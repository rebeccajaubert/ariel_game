import glassesArt from '../../generated-art/campus-bar/lunettes-verres-fonces.webp'
import lighterArt from '../../generated-art/dorm-room/desk/items/lighter.webp'
import jointArt from '../../generated-art/dorm-room/rug/jay.jpg.webp'
import flashlightArt from '../../generated-art/dorm-room/desk/items/flashlight.webp'
import boxArt from '../../generated-art/dorm-room/desk/items/box1.webp'
import footballArt from '../../generated-art/dorm-room/under-bed/football_deflated.webp'
import cakeArt from '../../generated-art/kitchen/gateau-erwan.webp'
import accessKeyArt from '../../generated-art/recording-studio/cle-acces-technique.webp'

export const items = {
  cake: { name: 'Gâteau au chocolat', image: cakeArt, description: 'La part de gâteau d’Erwan, pour reprendre des forces.' },
  accessKey: { name: 'Clé rouillée', image: accessKeyArt, description: 'Une vieille clé avec une étiquette « Accès technique ». Elle ouvre la porte des souterrains.' },
  glasses: { name: 'Lunettes aux verres foncés', image: glassesArt, description: 'La paire gagnée en résolvant l’énigme de Colin au Campus-bar.' },
  phone: { name: 'Téléphone', image: '', symbol: '📱', description: 'Ton téléphone, rendu par Rebecca.' },
  usb: { name: 'Clé USB', image: '', symbol: '💾', description: 'Tous tes nouveaux sons sont encore là.' },
  lighter: {
    name: 'Briquet',
    image: lighterArt,
    description: 'Le briquet trouvé dans la poche de la veste sur la chaise.',
  },
  ball: {
    name: 'Ballon de foot',
    image: footballArt,
    description: 'Le ballon retrouvé sous le matelas.',
  },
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
export const itemIds = Object.keys(items) as ItemId[]

export function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.hasOwn(items, value)
}
