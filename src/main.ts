import { sequence } from './content/sequence'
import { applyAction, type GameAction } from './game/model'
import { mountZone } from './game/render'
import { registerOfflineShell } from './pwa'
import { encodeSave, importSave } from './save/code'
import { openSaveStore, type SaveState } from './save/store'
import './style.css'

const title = document.getElementById('zone-title')!
const checkpoint = document.getElementById('checkpoint')!
const status = document.getElementById('status')!
const gameplay = document.getElementById('gameplay')!
const exportButton = document.querySelector<HTMLButtonElement>('#export')!
const importButton = document.querySelector<HTMLButtonElement>('#import')!
const exportField = document.getElementById('export-field')!
const exportCode = document.querySelector<HTMLTextAreaElement>('#export-code')!
const importCode = document.querySelector<HTMLTextAreaElement>('#import-code')!

async function start() {
  const store = await openSaveStore()
  let state = await store.read(sequence)
  let busy = false
  let mountedZone: string | undefined
  let puzzleView: ReturnType<typeof mountZone>

  function render() {
    const snapshot = state.kind === 'ready' ? state.snapshot : undefined
    const zone = snapshot && sequence.get(snapshot.zoneId)
    title.textContent = zone?.title ?? 'Save recovery'
    checkpoint.hidden = !snapshot
    checkpoint.textContent = snapshot ? `Checkpoint ${snapshot.checkpoint}` : ''
    if (zone?.id !== mountedZone) {
      mountedZone = zone?.id
      if (zone) puzzleView = mountZone(gameplay, zone, play)
      else {
        gameplay.replaceChildren()
        puzzleView = undefined
      }
    }
    if (snapshot) puzzleView?.render(snapshot, busy)
    exportButton.disabled = busy || !state.snapshot
    importButton.disabled = busy
  }

  async function changeProgress(commit: () => Promise<SaveState>, message: string, replaceView = false) {
    if (busy) return
    const active = document.activeElement
    const previousZone = mountedZone
    busy = true
    render()
    try {
      state = await commit()
      if (replaceView) mountedZone = undefined
      status.textContent = message
      exportCode.value = ''
      exportField.hidden = true
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Save failed. Try again.'
    } finally {
      busy = false
      render()
      if (previousZone !== mountedZone) title.focus()
      else if (active instanceof HTMLButtonElement && document.activeElement === document.body) {
        if (active.isConnected && !active.disabled && !active.hidden) active.focus()
        else (gameplay.querySelector<HTMLButtonElement>('#next:enabled') ?? title).focus()
      }
    }
  }

  function play(action: GameAction) {
    if (busy || state.kind !== 'ready') return
    const { snapshot, message } = applyAction(sequence, state.snapshot, action)
    if (!snapshot) {
      status.textContent = message
      return
    }
    void changeProgress(async () => ({
      kind: 'ready', snapshot, revision: await store.write(snapshot, state.revision),
    }), message)
  }

  exportButton.addEventListener('click', () => {
    if (!state.snapshot) return
    exportCode.value = encodeSave(state.snapshot)
    exportField.hidden = false
    exportCode.focus()
    exportCode.select()
  })

  document.getElementById('import-form')!.addEventListener('submit', event => {
    event.preventDefault()
    void changeProgress(async () => {
      const loaded = await importSave(importCode.value, store, sequence, state.revision)
      importCode.value = ''
      return { kind: 'ready', ...loaded }
    }, 'Save imported.', true)
  })

  if (state.kind === 'recovery') {
    status.textContent = state.reason + ' The original save is still stored. Import a valid code to replace it.'
  }
  render()
}

void start().catch(() => {
  title.textContent = 'Save storage unavailable'
  status.textContent = 'Reload to try opening your save again.'
})

void registerOfflineShell(document.getElementById('offline-status')!)
