import corridor from '../../generated-art/corridor/corridor.webp'
import hallway from '../../generated-art/hallway/hall_dorm.webp'
import kitchen from '../../generated-art/kitchen/kitchen.webp'
import campusBar from '../../generated-art/campus-bar/bobar.webp'
import recordingStudio from '../../generated-art/recording-studio/xray.webp'
import character1 from '../../generated-art/general/characters/scenes/cutouts/character_1.webp'
import character2 from '../../generated-art/general/characters/scenes/cutouts/character_2.webp'
import character4 from '../../generated-art/general/characters/scenes/cutouts/character_4.webp'
import character6 from '../../generated-art/general/characters/scenes/cutouts/character_6.webp'
import character10 from '../../generated-art/general/characters/scenes/cutouts/character_10.webp'
import character12 from '../../generated-art/general/characters/scenes/cutouts/character_12.webp'
import character13 from '../../generated-art/general/characters/scenes/cutouts/character_13.webp'
import type { AfterDormView } from '../content/after-dorm'

type SceneCharacter = {
  name: string
  image: string
  x: number
  feet: number
  height: number
  behindConsole?: true
}

export const afterDormArt = {
  corridor: {
    name: 'Corridor',
    backdrop: corridor,
    aspectRatio: 768 / 1376,
    characters: [{ name: 'Voisin du couloir', image: character10, x: 27, feet: 81, height: 35 }],
  },
  hallway: {
    name: 'Hallway',
    backdrop: hallway,
    aspectRatio: 1530 / 2720,
    characters: [
      { name: 'Personnage 6', image: character6, x: 23, feet: 77, height: 28 },
      { name: 'Personnage 12', image: character12, x: 43, feet: 84, height: 34 },
      { name: 'Personnage 13', image: character13, x: 60, feet: 75, height: 27 },
    ],
  },
  kitchen: {
    name: 'Cuisine',
    backdrop: kitchen,
    aspectRatio: 1448 / 1086,
    characters: [{ name: 'Personnage 4', image: character4, x: 24, feet: 88, height: 54 }],
  },
  campusBar: {
    name: 'Campus-bar',
    backdrop: campusBar,
    aspectRatio: 1536 / 1024,
    characters: [{ name: 'Personnage 1', image: character1, x: 69, feet: 89, height: 34 }],
  },
  recordingStudio: {
    name: 'Studio d’enregistrement',
    backdrop: recordingStudio,
    aspectRatio: 1086 / 1448,
    characters: [{ name: 'Personnage 2', image: character2, x: 26, feet: 61, height: 33, behindConsole: true }],
  },
} satisfies Record<AfterDormView, {
  name: string
  backdrop: string
  aspectRatio: number
  characters: SceneCharacter[]
}>
