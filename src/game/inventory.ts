import { items, type ItemId } from '../content/items'

function itemArt(id: ItemId, alt: string, src = items[id].image) {
  const frame = document.createElement('span')
  frame.className = 'inventory-art'
  if (id === 'flashlight') frame.classList.add(`inventory-art--${id}`)
  if (!src) {
    const item = items[id]
    const symbol = document.createElement('span')
    symbol.textContent = 'symbol' in item ? item.symbol : alt
    symbol.dataset.item = id
    frame.append(symbol)
    frame.setAttribute('aria-hidden', 'true')
    return frame
  }
  const image = new Image()
  image.src = src
  image.alt = alt
  frame.append(image)
  return frame
}

export function createInventory(inspect: (id: 'lockbox' | 'ball') => Promise<boolean>) {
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
    open(ids: readonly ItemId[], images: Partial<Record<ItemId, string>>, action?: { item: ItemId; label: string; use: () => Promise<boolean> }) {
      detail.replaceChildren()
      const buttons = ids.map(id => {
        const { name, description } = items[id]
        const button = document.createElement('button')
        button.type = 'button'
        button.setAttribute('aria-label', id === 'lockbox' && images.lockbox ? 'Boîte ouverte' : name)
        button.append(itemArt(id, '', images[id] ?? items[id].image))
        button.addEventListener('click', async () => {
          if ((id === 'lockbox' || id === 'ball') && await inspect(id)) {
            view.close()
            return
          }
          const artwork = itemArt(id, name)
          const text = document.createElement('p')
          text.textContent = description
          detail.replaceChildren(artwork, text)
          if (action?.item === id) {
            const use = document.createElement('button')
            use.type = 'button'
            use.textContent = action.label
            use.addEventListener('click', async () => {
              use.disabled = true
              if (await action.use()) view.close()
              else use.disabled = false
            })
            detail.append(use)
          }
        })
        return button
      })
      list.replaceChildren(...buttons)
      if (!buttons.length) list.textContent = 'Aucun objet pour l’instant.'
      view.showModal()
    },
  }
}
