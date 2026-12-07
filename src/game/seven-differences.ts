import sheetArt from '../../generated-art/dorm-room/desk/game_7diff.webp'

import { differences, requiredDifferences } from '../content/seven-differences'

export function createSevenDifferences(onFind: (index: number) => void) {
  const panel = document.createElement('section')
  panel.className = 'seven-differences'
  panel.setAttribute('aria-label', 'Jeu des 7 différences')
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const sheet = document.createElement('div')
  sheet.className = 'differences-sheet'
  const artwork = new Image()
  artwork.src = sheetArt
  artwork.alt = 'Deux dessins presque identiques d’une voiture rouge avec un cheval sur le capot.'
  sheet.append(artwork)

  const targets = differences.map((pair, index) => pair.map(([x, y], panelIndex) => {
    const target = document.createElement('button')
    target.type = 'button'
    target.className = 'difference-target'
    target.style.left = `${x}%`
    target.style.top = `${y}%`
    target.setAttribute('aria-label', `Zone ${index + 1}, image ${panelIndex + 1}`)
    target.addEventListener('click', () => onFind(index))
    sheet.append(target)
    return target
  }))

  panel.append(status, sheet)
  return {
    panel,
    status,
    show(found: readonly number[]) {
      status.textContent = `${Math.min(found.length, requiredDifferences)} / ${requiredDifferences} différences trouvées`
      targets.forEach((pair, index) => {
        for (const target of pair) {
          target.setAttribute('aria-pressed', String(found.includes(index)))
          target.disabled = found.length >= requiredDifferences
        }
      })
    },
  }
}
