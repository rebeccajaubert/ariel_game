import { sequence } from './content/sequence'
import { registerOfflineShell } from './pwa'
import { encodeSave, importSave } from './save/code'
import { openSaveStore, type SaveState } from './save/store'
import './style.css'

const title = document.getElementById('zone-title')!
const checkpoint = document.getElementById('checkpoint')!
const status = document.getElementById('status')!
const saveButton = document.querySelector<HTMLButtonElement>('#save')!
const nextButton = document.querySelector<HTMLButtonElement>('#next')!
const exportButton = document.querySelector<HTMLButtonElement>('#export')!
const importButton = document.querySelector<HTMLButtonElement>('#import')!
const exportField = document.getElementById('export-field')!
const exportCode = document.querySelector<HTMLTextAreaElement>('#export-code')!
const importCode = document.querySelector<HTMLTextAreaElement>('#import-code')!

async function start() {
  const store = await openSaveStore()
  let state = await store.read(sequence)
  let busy = false

  function render() {
    const snapshot = state.kind === 'ready' ? state.snapshot : undefined
    title.textContent = snapshot ? sequence.get(snapshot.zoneId)!.title : 'Save recovery'
    checkpoint.hidden = !snapshot
    checkpoint.textContent = snapshot ? `Checkpoint ${snapshot.checkpoint}` : ''
    saveButton.disabled = busy || !snapshot || snapshot.checkpoint === Number.MAX_SAFE_INTEGER
    nextButton.disabled = busy || !snapshot || !sequence.next(snapshot.zoneId)
    exportButton.disabled = busy || !state.snapshot
    importButton.disabled = busy
  }

  async function changeProgress(commit: () => Promise<SaveState>, message: string) {
    if (busy) return
    busy = true
    render()
    try {
      state = await commit()
      status.textContent = message
      exportCode.value = ''
      exportField.hidden = true
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Save failed. Try again.'
    } finally {
      busy = false
      render()
    }
  }

  saveButton.addEventListener('click', () => {
    if (state.kind !== 'ready') return
    const snapshot = { ...state.snapshot, checkpoint: state.snapshot.checkpoint + 1 }
    void changeProgress(async () => ({
      kind: 'ready', snapshot, revision: await store.write(snapshot, state.revision),
    }), 'Checkpoint saved.')
  })

  nextButton.addEventListener('click', () => {
    if (state.kind !== 'ready') return
    const next = sequence.next(state.snapshot.zoneId)
    if (!next) return
    const snapshot = { zoneId: next.id, checkpoint: 0 }
    void changeProgress(async () => ({
      kind: 'ready', snapshot, revision: await store.write(snapshot, state.revision),
    }), 'Zone saved.')
  })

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
    }, 'Save imported.')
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
