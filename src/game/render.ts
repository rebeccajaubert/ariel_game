import type { Zone } from '../content/sequence'
import type { Snapshot } from '../save/snapshot'
import type { GameAction } from './model'

type PlayableZone = Extract<Zone, { kind: 'playable' }>

export function mountZone(root: HTMLElement, zone: Zone, onAction: (action: GameAction) => void) {
  const description = document.createElement('p')
  description.textContent = zone.description
  root.replaceChildren(description)
  if (zone.kind === 'playable') return mountPuzzle(root, zone, onAction)
}

function mountPuzzle(root: HTMLElement, zone: PlayableZone, onAction: (action: GameAction) => void) {
  const { puzzle } = zone
  let selected = false

  function button(label: string, onClick: () => void) {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = label
    control.addEventListener('click', onClick)
    return control
  }

  function group(label: string) {
    const element = document.createElement('div')
    element.className = 'actions'
    element.setAttribute('role', 'group')
    element.setAttribute('aria-label', label)
    return element
  }

  const hotspots = group('Hotspots')
  const targets = zone.hotspots.map(hotspot => button(hotspot.label, () => {
    onAction({ type: selected ? 'use' : 'inspect', hotspotId: hotspot.id })
  }))
  hotspots.append(...targets)

  const inventory = group('Inventory')
  const item = button(puzzle.item, () => {
    selected = !selected
    renderSelection()
  })
  const prompt = document.createElement('p')
  prompt.textContent = 'Choose a hotspot to use the item.'
  inventory.append(item)
  const hintText = document.createElement('p')
  hintText.setAttribute('aria-live', 'polite')
  const solvedText = document.createElement('p')
  solvedText.textContent = puzzle.solved
  const controls = group('Progress')
  const hint = button('Reveal hint', () => onAction({ type: 'hint' }))
  const next = button('Continue', () => onAction({ type: 'advance' }))
  next.id = 'next'
  controls.append(hint, next)
  root.append(hotspots, inventory, prompt, hintText, solvedText, controls)

  function renderSelection() {
    item.setAttribute('aria-pressed', String(selected))
    prompt.hidden = !selected
  }

  return {
    render(snapshot: Snapshot, busy: boolean) {
      const stage = snapshot.progress?.stage
      const hints = snapshot.progress?.hints ?? 0
      if (stage !== 'carrying') selected = false
      inventory.hidden = stage !== 'carrying'
      item.disabled = busy
      renderSelection()
      for (const target of targets) target.disabled = busy
      hintText.hidden = hints === 0 || stage === 'solved'
      const latestHint = hints ? puzzle.hints[hints - 1] : ''
      if (hintText.textContent !== latestHint) hintText.textContent = latestHint
      solvedText.hidden = stage !== 'solved'
      hint.hidden = stage === 'solved'
      hint.disabled = busy || hints >= puzzle.hints.length
      next.disabled = busy || stage !== 'solved'
    },
  }
}
