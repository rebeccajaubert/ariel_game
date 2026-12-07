import type { DormStep } from '../content/dorm-room'
import './dorm-room.css'

const checkpoints = {
  dressing: 'Début — s’habiller',
  heardClick: 'Bruit de la serrure',
  lockedIn: 'Ariel se sait enfermé',
  suspectsSomeone: 'Qui a fermé la porte ?',
  looksForPhone: 'Chercher le téléphone',
  missingPhone: 'Téléphone introuvable',
  shoutsForHelp: 'Appeler à l’aide',
  hearsHallMusic: 'Musique dans le hall',
  considersWindow: 'Penser à la fenêtre',
  nobodyOutside: 'Personne dehors',
  remembersElie: 'Se souvenir d’Elie',
  remembersPipes: 'Le signal du radiateur',
  elieNearby: 'Elie est probablement chez lui',
  remembersCode: 'Le code d’urgence',
  boxedCode: 'Le code est dans la boîte',
  searching: 'Début de la fouille',
  foundBox: 'Tiroir — boîte trouvée',
} satisfies Record<DormStep, string>
const checkpointOrder = Object.keys(checkpoints) as DormStep[]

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

export function createDormDevPanel(onStart: (step: DormStep) => Promise<boolean>) {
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
  const actions = document.createElement('div')
  actions.className = 'dorm-dev-actions'
  actions.append(start, previous, reset)
  form.append(label, actions, createDevLink())
  panel.append(summary, form)

  let currentStep: DormStep = 'dressing'
  let jumping = false

  function previousStep() {
    return checkpointOrder[checkpointOrder.indexOf(currentStep) - 1]
  }

  function updateControls() {
    start.disabled = jumping
    reset.disabled = jumping
    previous.disabled = jumping || !previousStep()
  }

  function showStep(step: DormStep) {
    currentStep = step
    select.value = step
    updateControls()
  }

  async function jump(step: DormStep) {
    if (jumping) return
    jumping = true
    updateControls()
    try {
      if (await onStart(step)) showStep(step)
    } finally {
      jumping = false
      updateControls()
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
    if (Object.hasOwn(checkpoints, select.value)) void jump(select.value as DormStep)
  })
  reset.addEventListener('click', () => { void jump('dressing') })
  previous.addEventListener('click', () => {
    const step = previousStep()
    if (step) void jump(step)
  })
  showStep(currentStep)
  return { panel, showStep }
}
