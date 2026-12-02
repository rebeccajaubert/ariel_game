import bubbleArt from '../../visuals/general/dialogue_bubble.png'
import './dialogue.css'

export function createDialogue(speaker: string, line: string) {
  const element = document.createElement('div')
  element.className = 'dialogue'

  const art = new Image()
  art.src = bubbleArt
  art.alt = ''
  const text = document.createElement('p')
  text.setAttribute('aria-label', speaker)
  text.textContent = line
  element.append(art, text)
  return element
}
