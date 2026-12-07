const drawerChoices = ['Haut', 'Milieu', 'Bas'] as const

export function createDrawerPicker(openDrawer: (choice: typeof drawerChoices[number]) => Promise<boolean>) {
  const view = document.createElement('dialog')
  view.className = 'drawer-picker'
  view.setAttribute('aria-labelledby', 'drawer-picker-title')
  const title = document.createElement('h2')
  title.id = 'drawer-picker-title'
  title.textContent = 'Quel tiroir ouvrir ?'

  const options = document.createElement('div')
  options.className = 'drawer-picker-options'
  const notice = document.createElement('p')
  notice.setAttribute('role', 'status')
  const cancel = document.createElement('button')
  cancel.type = 'button'
  cancel.textContent = 'Annuler'
  cancel.addEventListener('click', () => view.close())

  let bottomEmpty = false
  const buttons = drawerChoices.map(choice => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = choice
    if (choice === 'Haut') {
      const arrow = document.createElement('span')
      arrow.className = 'drawer-guide-arrow'
      arrow.setAttribute('aria-hidden', 'true')
      arrow.textContent = '↓'
      button.append(arrow)
    }
    button.addEventListener('click', async () => {
      if (choice === 'Bas' && bottomEmpty) {
        notice.textContent = 'Il est vide maintenant.'
        return
      }
      options.inert = true
      cancel.disabled = true
      notice.textContent = ''
      try {
        if (await openDrawer(choice)) view.close()
        else notice.textContent = 'Impossible d’enregistrer l’ouverture. Réessaie.'
      } finally {
        options.inert = false
        cancel.disabled = false
      }
    })
    options.append(button)
    return { choice, button }
  })
  view.addEventListener('cancel', event => {
    if (cancel.disabled) event.preventDefault()
  })
  view.append(title, options, notice, cancel)

  return {
    view,
    open(guideUpper: boolean, flashlightCollected: boolean) {
      bottomEmpty = flashlightCollected
      view.classList.toggle('drawer-picker--guided', guideUpper)
      for (const { choice, button } of buttons) button.disabled = guideUpper && choice !== 'Haut'
      notice.textContent = ''
      view.showModal()
    },
  }
}
