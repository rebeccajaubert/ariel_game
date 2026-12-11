import bubbleArt from '../../generated-art/general/interface/dialogue_bubble.webp'
import './dialogue.css'

export type Portrait = { base: string; clothing?: string }

export function createDialogue(speaker: string, line: string, portrait?: Portrait, onAdvance?: () => void, actionLabel = 'Réplique suivante.') {
  const element = document.createElement('div')
  element.className = 'dialogue'

  const art = new Image()
  art.src = bubbleArt
  art.alt = ''
  art.className = 'dialogue-art'
  const text = document.createElement('p')
  text.setAttribute('aria-label', speaker)
  text.textContent = line
  element.append(art, text)

  if (portrait) {
    const portraitFrame = document.createElement('span')
    portraitFrame.className = 'dialogue-portrait'
    portraitFrame.setAttribute('aria-hidden', 'true')
    for (const source of portrait.clothing ? [portrait.base, portrait.clothing] : [portrait.base]) {
      const image = new Image()
      image.src = source
      image.alt = ''
      portraitFrame.append(image)
    }
    element.append(portraitFrame)
  }

  if (onAdvance) {
    const next = document.createElement('button')
    next.type = 'button'
    next.className = 'dialogue-next'
    next.setAttribute('aria-label', `${speaker}. ${line} ${actionLabel}`)
    next.addEventListener('click', onAdvance)
    element.append(next)
  }
  return element
}
