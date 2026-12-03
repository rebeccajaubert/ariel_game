import roomArt from '../visuals/dorm-room/room.jpg'
import wardrobeArt from '../visuals/dorm-room/wardrobe_menu.jpg'
import arielArt from '../visuals/general/main_character.png'
import { createDialogue } from './game/dialogue'
import { registerOfflineShell } from './pwa'
import './dorm-room.css'

const openingLine = 'I should get dressed. I have class soon.'
const scene = document.getElementById('dorm-room')!

function artwork(source: string, alt = '') {
  const image = new Image()
  image.src = source
  image.alt = alt
  return image
}

const room = document.createElement('div')
room.className = 'room'
const avatar = artwork(arielArt, 'Ariel')
avatar.className = 'ariel'

const wardrobe = document.createElement('button')
wardrobe.type = 'button'
wardrobe.className = 'wardrobe-hotspot'
wardrobe.setAttribute('aria-label', 'Open wardrobe')
wardrobe.setAttribute('aria-haspopup', 'dialog')
const arrow = document.createElement('span')
arrow.className = 'wardrobe-arrow'
arrow.setAttribute('aria-hidden', 'true')
wardrobe.append(arrow)

const wardrobeView = document.createElement('dialog')
wardrobeView.className = 'wardrobe-view'
wardrobeView.setAttribute('aria-label', 'Wardrobe')
const close = document.createElement('button')
close.type = 'button'
close.className = 'wardrobe-close'
close.setAttribute('aria-label', 'Close wardrobe')
close.textContent = '×'
close.autofocus = true
wardrobeView.append(artwork(wardrobeArt, 'Open wardrobe with clothes and shoes'), avatar, close)

const dialogue = createDialogue('Ariel', openingLine)
room.append(artwork(roomArt), wardrobe, dialogue)
scene.append(room, wardrobeView)

wardrobe.addEventListener('click', () => wardrobeView.showModal())
close.addEventListener('click', () => wardrobeView.close())
wardrobeView.addEventListener('close', () => wardrobe.focus())

void registerOfflineShell(document.getElementById('offline-status')!)
