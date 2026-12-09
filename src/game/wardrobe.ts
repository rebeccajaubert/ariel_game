import arielArt from '../../generated-art/general/characters/main_character.webp'
import wardrobeArt from '../../generated-art/dorm-room/wardrobe/wardrobe_menu.webp'
import { garments, layerOrder, type Outfit } from '../content/wardrobe'

export function createWardrobe(onConfirm: (outfit: Outfit) => Promise<boolean>) {
  let selection: Outfit = {}

  const view = document.createElement('dialog')
  view.className = 'wardrobe-view'
  view.setAttribute('aria-label', 'Armoire')

  const backdrop = new Image()
  backdrop.src = wardrobeArt
  backdrop.alt = ''
  const avatar = document.createElement('div')
  avatar.className = 'ariel'
  const base = new Image()
  base.src = arielArt
  base.alt = 'Personnage principal'
  avatar.append(base)

  const layers = layerOrder.map(slot => {
    const image = new Image()
    image.alt = ''
    image.className = 'garment-layer'
    image.dataset.slot = slot
    avatar.append(image)
    return { slot, image }
  })

  const choices = document.createElement('div')
  choices.className = 'wardrobe-choices'
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', 'Vêtements')
  const buttons = garments.map(garment => {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-label', garment.label)
    const thumb = new Image()
    thumb.alt = ''
    thumb.src = garment.art
    thumb.className = `garment-thumb garment-thumb--${garment.slot}`
    button.append(thumb)
    button.addEventListener('click', () => {
      if (selection[garment.slot] === garment.id) delete selection[garment.slot]
      else selection[garment.slot] = garment.id
      renderSelection()
    })
    choices.append(button)
    return { button, garment }
  })

  function renderSelection() {
    for (const { slot, image } of layers) {
      const garment = garments.find(garment => garment.id === selection[slot])
      image.hidden = !garment
      if (garment) {
        image.src = garment.art
        image.dataset.garment = garment.id
      } else {
        image.removeAttribute('src')
        delete image.dataset.garment
      }
    }
    for (const { button, garment } of buttons) {
      button.setAttribute('aria-pressed', String(selection[garment.slot] === garment.id))
    }
  }

  const heading = document.createElement('h2')
  heading.className = 'wardrobe-heading'
  heading.textContent = 'Armoire'
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'wardrobe-close'
  close.setAttribute('aria-label', 'Fermer l’armoire')
  close.textContent = '×'
  close.autofocus = true
  close.addEventListener('click', () => view.close())

  const actions = document.createElement('div')
  actions.className = 'wardrobe-actions'
  const reset = document.createElement('button')
  reset.type = 'button'
  reset.textContent = 'Réinitialiser'
  reset.addEventListener('click', () => {
    selection = {}
    renderSelection()
  })
  const confirm = document.createElement('button')
  confirm.type = 'button'
  confirm.textContent = 'Porter cette tenue'
  const notice = document.createElement('p')
  notice.className = 'wardrobe-save-notice'
  notice.setAttribute('role', 'alert')
  view.addEventListener('cancel', event => {
    if (confirm.disabled) event.preventDefault()
  })
  confirm.addEventListener('click', async () => {
    confirm.disabled = true
    close.disabled = true
    reset.disabled = true
    choices.inert = true
    notice.textContent = ''
    try {
      if (await onConfirm({ ...selection })) view.close()
      else notice.textContent = 'La tenue n’a pas pu être enregistrée.'
    } finally {
      confirm.disabled = false
      close.disabled = false
      reset.disabled = false
      choices.inert = false
    }
  })

  actions.append(reset, confirm)
  view.append(backdrop, avatar, choices, heading, close, actions, notice)
  renderSelection()

  return {
    view,
    open(outfit: Outfit) {
      selection = { ...outfit }
      notice.textContent = ''
      renderSelection()
      view.showModal()
    },
  }
}
