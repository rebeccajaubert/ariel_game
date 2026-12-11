import { afterDormViews } from '../content/after-dorm'
import type { DormProgress } from '../save/dorm-room'
import type { DormStep } from '../content/dorm-room'
import './dorm-room.css'

const checkpoints = {
  dressing: 'Début — s’habiller',
  heardClick: 'Bruit de la serrure',
  lockedIn: 'Découvrir que la porte est verrouillée',
  suspectsSomeone: 'Qui a fermé la porte ?',
  looksForPhone: 'Chercher le téléphone',
  missingPhone: 'Téléphone introuvable',
  shoutsForHelp: 'Appeler à l’aide',
  hearsHallMusic: 'Musique dans le hall',
  considersWindow: 'Penser à la fenêtre',
  nobodyOutside: 'Personne dehors',
  remembersElie: 'Se souvenir du signal',
  remembersPipes: 'Le signal du radiateur',
  elieNearby: 'Le voisin est probablement dans sa chambre',
  remembersCode: 'Le code d’urgence',
  boxedCode: 'Le code est dans la boîte',
  searching: 'Début de la fouille',
  foundBox: 'Tiroir — boîte trouvée',
} satisfies Record<DormStep, string>
const checkpointOrder = Object.keys(checkpoints) as DormStep[]

export function previousDormPreview(progress: DormProgress): Partial<DormProgress> | undefined {
  const sceneIndex = afterDormViews.findIndex(view => view === progress.view)
  if (sceneIndex > 0) return { view: afterDormViews[sceneIndex - 1], sceneDialogue: undefined }
  if (sceneIndex === 0) {
    if (!progress.boxUnlocked) return { view: 'room', corridorBeat: undefined }
    return { view: 'radiator', corridorBeat: undefined, inventory: [...progress.inventory, 'lockbox'] }
  }
  if (progress.boxUnlocked) {
    if (progress.view === 'box' || progress.view === 'boxCode') {
      return { view: 'boxCode', step: 'foundBox', boxUnlocked: false }
    }
    return { view: 'boxCode', step: 'foundBox' }
  }
  if (progress.view === 'boxCode') return { view: 'box', step: 'foundBox' }
  if (progress.view === 'box' && progress.boxLine > 0) {
    return { boxLine: progress.boxLine - 1 }
  }
  const step = checkpointOrder[checkpointOrder.indexOf(progress.step) - 1]
  if (step) return { step, view: 'room' }
}

const url = new URL(window.location.href)
export const devMode = url.searchParams.get('dev') === '1'

export function createDevLink() {
  const target = new URL(url)
  if (devMode) target.searchParams.delete('dev')
  else target.searchParams.set('dev', '1')

  const link = document.createElement('a')
  link.href = target.href
  link.textContent = devMode ? 'Revenir à ma partie' : 'Mode DEV'
  return link
}

export function createDormDevPanel(
  onStart: (step: DormStep) => Promise<boolean>,
  onNextScene: () => Promise<boolean>,
  onPrevious: () => Promise<boolean>,
) {
  const panel = document.createElement('details')
  panel.className = 'dorm-dev-panel'
  panel.open = true
  const summary = document.createElement('summary')
  summary.textContent = 'Mode DEV · Partie de test'

  const form = document.createElement('form')
  const label = document.createElement('label')
  label.textContent = 'Point de départ'
  const select = document.createElement('select')
  for (const [step, name] of Object.entries(checkpoints)) select.add(new Option(name, step))
  label.append(select)

  const start = document.createElement('button')
  start.type = 'submit'
  start.textContent = 'Démarrer ici'
  const reset = document.createElement('button')
  reset.type = 'button'
  reset.textContent = 'Repartir de zéro'
  const previous = document.createElement('button')
  previous.type = 'button'
  previous.textContent = 'Étape précédente'
  const next = document.createElement('button')
  next.type = 'button'
  next.textContent = 'Suivant'
  const actions = document.createElement('div')
  actions.className = 'dorm-dev-actions'
  actions.append(start, previous, next, reset)
  form.append(label, actions, createDevLink())
  panel.append(summary, form)

  let jumping = false
  let canAdvance = true
  let canGoBack = false

  function updateControls() {
    next.disabled = jumping || !canAdvance
    start.disabled = jumping
    reset.disabled = jumping
    previous.disabled = jumping || !canGoBack
  }

  function showStep(step: DormStep, hasNextScene: boolean, hasPrevious: boolean) {
    canAdvance = hasNextScene
    canGoBack = hasPrevious
    select.value = step
    updateControls()
  }

  async function jump(action: () => Promise<boolean>) {
    if (jumping) return
    jumping = true
    updateControls()
    try {
      await action()
    } finally {
      jumping = false
      updateControls()
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
    if (Object.hasOwn(checkpoints, select.value)) void jump(() => onStart(select.value as DormStep))
  })
  reset.addEventListener('click', () => { void jump(() => onStart('dressing')) })
  previous.addEventListener('click', () => { void jump(onPrevious) })
  next.addEventListener('click', () => { void jump(onNextScene) })
  showStep('dressing', true, false)
  return { panel, showStep }
}
