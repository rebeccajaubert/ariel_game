import colin from '../../generated-art/campus-bar/cutouts/character_8-detoure.webp'
import rebecca from '../../generated-art/reveal/cutouts/character_3.webp'
export { default as rebeccaBack } from '../../generated-art/reveal/cutouts/character_3_back.webp'
import meriadec from '../../generated-art/underground-tunnels/cutouts/character_9.webp'
import flo from '../../generated-art/underground-tunnels/cutouts/character_7.webp'
import undergroundTunnels from '../../generated-art/underground-tunnels/passage.webp'
import revealPitch from '../../generated-art/reveal/terrain-de-foot-banderole.webp'
import corridor from '../../generated-art/corridor/corridor.webp'
import mailbox from '../../generated-art/hallway/mailbox.webp'
import letter from '../../generated-art/hallway/mailbox-letter.webp'
import hallway from '../../generated-art/hallway/hall_dorm.webp'
import kitchen from '../../generated-art/kitchen/kitchen-portrait.webp'
import campusBar from '../../generated-art/campus-bar/bobar-cadre-iphone.webp'
import recordingStudio from '../../generated-art/recording-studio/xray.webp'
import character1 from '../../generated-art/campus-bar/cutouts/character_1.webp'
import character2 from '../../generated-art/recording-studio/cutouts/character_2.webp'
import erwanCasual from '../../generated-art/reveal/cutouts/character_11.webp'
import violaine from '../../generated-art/reveal/cutouts/character_5.webp'
import erwan from '../../generated-art/kitchen/cutouts/character_cooking.webp'
import character4 from '../../generated-art/kitchen/cutouts/character_4.webp'
import lauraWithConsole from '../../generated-art/kitchen/cutouts/character_4_ds.webp'
import lauraSeated from '../../generated-art/kitchen/cutouts/laura-seated.webp'
import character6 from '../../generated-art/hallway/cutouts/character_6.webp'
import character10 from '../../generated-art/corridor/cutouts/character_10.webp'
import character10Bis from '../../generated-art/corridor/cutouts/character_10_bis.webp'
import character12 from '../../generated-art/hallway/cutouts/character_12.webp'
import character13 from '../../generated-art/hallway/cutouts/character_13.webp'
import aurelSeated from '../../generated-art/hallway/cutouts/aurel-seated.webp'
import adriSeated from '../../generated-art/hallway/cutouts/adri-seated.webp'
import type { AfterDormView, SceneConversationId } from '../content/after-dorm'

type SceneCharacter = {
  name: string
  label: string
  conversation?: SceneConversationId
  image: string
  portrait?: string
  x: number
  feet: number
  height: number
}

export const partyRebecca: SceneCharacter = {
  name: 'Rebecca', label: 'Rebecca', image: rebecca, x: 51, feet: 78, height: 41,
}

export const hallMailboxArt = { mailbox, letter, bounds: [30, 51, 19, 10.5] } as const

export const afterDormArt: Record<AfterDormView, {
  name: string
  backdrop: string
  aspectRatio: number
  characters: SceneCharacter[]
  exit?: {
    label: string
    question: string
    bounds: readonly [left: number, top: number, width: number, height: number]
  }
}> = {
  corridor: {
    name: 'Corridor',
    backdrop: corridor,
    aspectRatio: 736 / 1319,
    exit: { label: 'Escaliers', question: 'Descendre ?', bounds: [53, 68, 47, 32] },
    characters: [{ name: 'Elie', label: 'Voisin du couloir', image: character10Bis, portrait: character10, x: 30, feet: 84, height: 36 }],
  },
  hallway: {
    name: 'Hall',
    backdrop: hallway,
    aspectRatio: 1530 / 2720,
    exit: { label: 'Porte grise vers la cuisine', question: 'Aller à la cuisine ?', bounds: [54, 50, 6, 13] },
    characters: [
      { name: 'Amaury', label: 'Amaury', conversation: 'amaury', image: character6, x: 23, feet: 77, height: 28 },
      { name: 'Aurel', label: 'Aurel', conversation: 'aurel', image: aurelSeated, portrait: character13, x: 66, feet: 71, height: 16 },
      { name: 'Adri', label: 'Adri', conversation: 'adri', image: adriSeated, portrait: character12, x: 50, feet: 71, height: 16 },
    ],
  },
  kitchen: {
    name: 'Cuisine',
    backdrop: kitchen,
    aspectRatio: 9 / 16,
    exit: { label: 'Ouvrir la porte de la cuisine', question: 'Aller au Campus-bar ?', bounds: [34.4, 34.1, 14.2, 19.2] },
    characters: [
      { name: 'Erwan', label: 'Erwan', conversation: 'erwan', image: erwan, x: 28.6, feet: 71.9, height: 33 },
      { name: 'Laura', label: 'Laura', conversation: 'laura', image: lauraSeated, portrait: lauraWithConsole, x: 80.5, feet: 57.7, height: 12.5 },
    ],
  },
  campusBar: {
    name: 'Campus-bar',
    backdrop: campusBar,
    aspectRatio: 9 / 16,
    exit: { label: 'Passer par l’entrée du Campus-bar', question: 'Aller au studio ?', bounds: [35, 57, 26, 16] },
    characters: [
      { name: 'Salva', label: 'Salva', conversation: 'salva', image: character1, x: 69, feet: 83, height: 20.7 },
      { name: 'Colin', label: 'Colin', conversation: 'barPlayer', image: colin, x: 24, feet: 81, height: 24 },
    ],
  },
  recordingStudio: {
    name: 'Studio d’enregistrement',
    backdrop: recordingStudio,
    aspectRatio: 1086 / 1448,
    exit: { label: 'Passer par la porte du studio', question: 'Descendre dans les souterrains ?', bounds: [51, 19, 17, 34] },
    characters: [{ name: 'Amin', label: 'Amin', conversation: 'amin', image: character2, x: 85, feet: 78.4, height: 52 }],
  },
  undergroundTunnels: {
    name: 'Tunnels',
    backdrop: undergroundTunnels,
    aspectRatio: 1199 / 1312,
    characters: [
      { name: 'Flo', label: 'Flo', image: flo, x: 70, feet: 83, height: 55 },
      { name: 'Mériadec', label: 'Mériadec', image: meriadec, x: 54, feet: 145, height: 114 },
    ],
  },
  reveal: {
    name: 'Fête surprise',
    backdrop: revealPitch,
    aspectRatio: 3 / 4,
    characters: [
      { name: 'Elie', label: 'Elie', image: character10Bis, x: 12, feet: 95, height: 39 },
      { name: 'Amaury', label: 'Amaury', image: character6, x: 22, feet: 76, height: 32 },
      { name: 'Aurel', label: 'Aurel', image: character13, x: 30, feet: 97, height: 40 },
      { name: 'Amin', label: 'Amin', image: character2, x: 36, feet: 78, height: 34 },
      { name: 'Salva', label: 'Salva', image: character1, x: 66, feet: 77, height: 34 },
      { name: 'Erwan', label: 'Erwan', image: erwanCasual, x: 70, feet: 96, height: 41 },
      { name: 'Laura', label: 'Laura', image: character4, x: 88, feet: 97, height: 41 },
      { name: 'Adri', label: 'Adri', image: character12, x: 79, feet: 77, height: 33 },
      { name: 'Violaine', label: 'Violaine', image: violaine, x: 50, feet: 98, height: 43 },
      partyRebecca,
      { name: 'Mériadec', label: 'Mériadec', image: meriadec, x: 86, feet: 69, height: 28 },
      { name: 'Colin', label: 'Colin', image: colin, x: 12, feet: 69, height: 27 },
    ],
  },
}
