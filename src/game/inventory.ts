import { items, type ItemId } from '../content/items'

function itemArt(id: ItemId, alt: string) {
  const frame = document.createElement('span')
  frame.className = 'inventory-art'
  if (id === 'flashlight') frame.classList.add(`inventory-art--${id}`)
  const image = new Image()
  image.src = items[id].image
  image.alt = alt
  frame.append(image)
  return frame
}

export function createInventory(openBox: () => Promise<boolean>) {
  const view = document.createElement('dialog')
  view.className = 'inventory-view'
  view.setAttribute('aria-labelledby', 'inventory-title')
  const title = document.createElement('h2')
  title.id = 'inventory-title'
  title.textContent = 'Inventaire'
  const list = document.createElement('div')
  list.className = 'inventory-items'
  const detail = document.createElement('div')
  const close = document.createElement('button')
  close.type = 'button'
  close.textContent = 'Fermer'
  close.addEventListener('click', () => view.close())
  view.append(title, list, detail, close)

  return {
    view,
    open(ids: readonly ItemId[]) {
      detail.replaceChildren()
      const buttons = ids.map(id => {
        const { name, description } = items[id]
        const button = document.createElement('button')
        button.type = 'button'
        button.setAttribute('aria-label', name)
        button.append(itemArt(id, ''))
        button.addEventListener('click', async () => {
          if (id === 'lockbox') {
            if (await openBox()) view.close()
            return
          }
          const artwork = itemArt(id, name)
          const text = document.createElement('p')
          text.textContent = description
          detail.replaceChildren(artwork, text)
        })
        return button
      })
      list.replaceChildren(...buttons)
      if (!buttons.length) list.textContent = 'Aucun objet pour l’instant.'
      view.showModal()
    },
  }
}
