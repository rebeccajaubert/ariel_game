import boardGameArt from '../generated-art/dorm-room/desk/items/boardgame.webp'
import radiatorCutout from '../generated-art/dorm-room/radiator/radiator.webp'
import laptopDocsArt from '../generated-art/dorm-room/laptop/laptop_doc.webp'
import laptopMailArt from '../generated-art/dorm-room/laptop/laptop_mail.webp'
import laptopHomeArt from '../generated-art/dorm-room/laptop/laptop_home.webp'
import rugArt from '../generated-art/dorm-room/rug/corner_rug_jay.webp'
import radiatorArt from '../generated-art/dorm-room/radiator/zoom_radiator.webp'
import openBoxArt from '../generated-art/dorm-room/desk/items/box1_open.webp'
import inflatedBallArt from '../generated-art/dorm-room/under-bed/football_with_digit.webp'
import ballArt from '../generated-art/dorm-room/under-bed/football_deflated.webp'
import heartArt from '../generated-art/dorm-room/frames/heart_frame_behind.webp'
import bedFramesArt from '../generated-art/dorm-room/frames/zoom_frames_bed_wall.webp'
import deskFramesArt from '../generated-art/dorm-room/frames/zoom_frames_desk.webp'
import notebookArt from '../generated-art/dorm-room/desk/items/notebook.webp'
import bottomArt from '../generated-art/dorm-room/desk/zoom_desk_bottom_drawer_with_flashlight.webp'
import middleArt from '../generated-art/dorm-room/desk/zoom_desk_middle_drawer_with_notebook.webp'
import emptyDrawerArt from '../generated-art/dorm-room/desk/zoom_desk_upper_drawer_after_pickup.webp'
import roomArt from '../generated-art/dorm-room/room.webp'
import deskArt from '../generated-art/dorm-room/desk/zoom_desk.webp'
import openDrawerArt from '../generated-art/dorm-room/desk/zoom_desk_upper_drawer_with_box.webp'
import { items, type ItemId } from './content/items'
import arielArt from '../generated-art/general/characters/main_character.webp'
import lockClick from './audio/dorm-lock-click.wav?url'
import shortFilmAudio from '../visuals/dorm-room/laptop/court-metrage.mp3?url'
import { afterDormViews } from './content/after-dorm'
import { afterDormArt } from './game/after-dorm-art'
import { dormBox, dormDialogue, dormLockSound, dormSignal, dormTutorial } from './content/dorm-room'
import { topArtwork } from './content/wardrobe'
import { dormHintTopics } from './game/dorm-hints'
import { createDialogue } from './game/dialogue'
import { listenForBreath } from './game/breath'
import { createInventory } from './game/inventory'
import { createDrawerPicker } from './game/drawer-picker'
import { differences as differenceLocations, requiredDifferences } from './content/seven-differences'
import { createSevenDifferences } from './game/seven-differences'
import { createWardrobe } from './game/wardrobe'
import { registerOfflineShell } from './pwa'
import { newDormProgress, openDormSave, type DormProgress } from './save/dorm-room'
import './dorm-room.css'

const scene = document.getElementById('dorm-room')!
const saveNotice = document.createElement('p')
saveNotice.className = 'room-save-notice'
saveNotice.setAttribute('role', 'alert')
scene.append(saveNotice)

async function startDormRoom() {
  const dev = (import.meta.env.DEV || import.meta.env.MODE === 'dev-preview')
    && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    ? await import('./dev/dorm-room') : undefined
  if (dev && !dev.devMode) document.querySelector('.room-tools')!.prepend(dev.createDevLink())
  const save = await openDormSave(dev?.devMode ? 'dev' : 'game')
  let progress = save.initial
  let renderedView: DormProgress['view'] | undefined
  let saving = false
  const clickSound = new Audio(lockClick)
  clickSound.preload = 'auto'

  const room = document.createElement('div')
  room.className = 'room'
  const backdrop = new Image()
  backdrop.alt = ''
  const cast = document.createElement('div')
  cast.className = 'room-cast'
  const drawerOpening = new Image()
  drawerOpening.className = 'drawer-opening'
  drawerOpening.src = deskArt
  drawerOpening.alt = ''
  const wardrobe = document.createElement('button')
  wardrobe.type = 'button'
  wardrobe.className = 'wardrobe-hotspot'
  wardrobe.setAttribute('aria-label', 'Ouvrir l’armoire')
  wardrobe.setAttribute('aria-haspopup', 'dialog')
  const arrow = document.createElement('span')
  arrow.className = 'wardrobe-arrow'
  arrow.setAttribute('aria-hidden', 'true')
  wardrobe.append(arrow)

  const drawer = document.createElement('button')
  drawer.type = 'button'
  drawer.className = 'drawer-hotspot'
  drawer.setAttribute('aria-label', 'Fouiller les tiroirs')
  drawer.setAttribute('aria-haspopup', 'dialog')
  const back = document.createElement('button')
  back.type = 'button'
  back.className = 'room-back'
  back.textContent = 'Retour à la chambre'
  const backArrow = document.createElement('span')
  backArrow.className = 'room-back-arrow'
  backArrow.setAttribute('aria-hidden', 'true')
  back.append(backArrow)
  const box = document.createElement('div')
  box.className = 'drawer-find lockbox-closeup'
  const boxImage = new Image()
  boxImage.src = items.lockbox.image
  boxImage.alt = `${dormBox.label}. ${dormBox.symbolsLabel}.`
  box.append(boxImage)
  const inspectBox = document.createElement('button')
  inspectBox.type = 'button'
  inspectBox.className = 'inspect-box-hotspot'
  inspectBox.setAttribute('aria-label', 'Examiner la boîte')

  const notebook = new Image()
  notebook.src = notebookArt
  notebook.alt = 'Carnet. Intégrale de zéro à deux de deux x plus un, par rapport à x.'
  const notebookView = document.createElement('div')
  notebookView.className = 'drawer-find'
  notebookView.append(notebook)

  function hotspot(className: string, label: string, action: () => void) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = className
    button.setAttribute('aria-label', label)
    button.addEventListener('click', action)
    return button
  }
  const inspectNotebook = hotspot('drawer-item notebook-hotspot', 'Lire le carnet', () => {
    void commit({ ...progress, view: 'notebook', notebookSeen: true })
  })
  const pickup = document.createElement('dialog')
  pickup.className = 'item-pickup'
  const pickupArt = new Image()
  const pickupLabel = document.createElement('p')
  const dismissPickup = button('Continuer', () => pickup.close())
  pickup.append(pickupArt, pickupLabel, dismissPickup)
  let pickupTimeout: number | undefined
  pickup.addEventListener('close', () => {
    clearTimeout(pickupTimeout)
    const focusTarget = progress.view === 'ball' || progress.view === 'jacket' ? back
      : inventoryHint.hidden ? drawer : openInventory
    focusTarget.focus()
  })
  async function collectItem(id: ItemId, view: DormProgress['view']) {
    if (progress.inventory.includes(id)) return
    if (!await commit({ ...progress, view, inventory: [...progress.inventory, id] })) return
    if (id === 'lockbox') {
      back.focus()
      return
    }
    const item = items[id]
    const announcement = `${item.name} ${id === 'flashlight' ? 'ajoutée' : 'ajouté'} à l’inventaire`
    pickupArt.classList.toggle('item-pickup-art--contain', id === 'joint' || id === 'lighter')
    pickupArt.src = item.image
    pickupArt.alt = item.name
    pickup.setAttribute('aria-label', announcement)
    pickupLabel.textContent = 'Objet ajouté à l’inventaire'
    pickup.showModal()
    pickupTimeout = window.setTimeout(() => { if (pickup.open) pickup.close() }, 2200)
  }
  const takeFlashlight = hotspot('drawer-item flashlight-hotspot', 'Ramasser la lampe torche', () => {
    void collectItem('flashlight', 'deskClosed')
  })
  const jacket = hotspot('frame-hotspot jacket-hotspot', 'Examiner la veste sur la chaise', async () => {
    if (await commit({ ...progress, view: 'jacket' })) back.focus()
  })
  const jacketPocket = hotspot('frame-hotspot jacket-pocket', 'Fouiller la poche de la veste', () => {
    void collectItem('lighter', 'jacket')
  })
  const deskFrames = hotspot('frame-hotspot desk-frames', 'Examiner les cadres près du bureau', () => {
    void commit({ ...progress, view: 'deskFrames' })
  })
  const bedFrames = hotspot('frame-hotspot bed-frames', 'Examiner les cadres près du lit', () => {
    void commit({ ...progress, view: 'bedFrames' })
  })

  function button(label: string, action: () => void) {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = label
    control.addEventListener('click', action)
    return control
  }
  function confirmAction(question: string, accepted: () => void) {
    const dialog = document.createElement('dialog')
    dialog.className = 'drawer-picker'
    dialog.setAttribute('aria-label', question)
    const title = document.createElement('h2')
    title.textContent = question
    dialog.append(title, button('Oui', () => { dialog.close(); accepted() }), button('Non', () => dialog.close()))
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    scene.append(dialog)
    dialog.showModal()
  }

  const flipPhoto = hotspot('drawer-item heart-frame-hotspot', 'Retourner la photo', () => {
    confirmAction('Retourner cette photo ?', () => {
      confirmAction('Mes colocataires vont râler si je déplace le cadre. Je le retourne quand même ?', () => {
        void commit({ ...progress, view: 'heart', heartSeen: true })
      })
    })
  })
  const mattress = hotspot('frame-hotspot mattress-hotspot', 'Examiner le matelas sous le lit', () => {
    confirmAction('Mes colocataires vont râler si je déplace le matelas. Je le bouge quand même ?', () => {
      void collectItem('ball', 'ball')
    })
  })
  const radiator = hotspot('frame-hotspot radiator-hotspot', 'Examiner le radiateur', () => {
    void commit({ ...progress, view: 'radiator' })
  })
  const examineRug = hotspot('frame-hotspot rug-hotspot', 'Soulever le tapis', async () => {
    if (saving) return
    if (progress.inventory.includes('joint')) {
      showRoomPrompt('Il n’y a plus rien sous le tapis.')
      return
    }
    if (await commit({ ...progress, view: 'rug' })) back.focus()
  })
  const collectJoint = hotspot('frame-hotspot joint-hotspot', 'Ramasser le joint', () => {
    void collectItem('joint', 'room')
  })
  const laptop = hotspot('frame-hotspot laptop-hotspot', 'Examiner l’ordinateur', async () => {
    if (await commit({ ...progress, view: 'laptopHome' })) back.focus()
  })
  const boardGame = hotspot('frame-hotspot board-game-hotspot', 'Examiner le jeu de société', async () => {
    if (await commit({ ...progress, view: 'boardGame' })) playDifferences.focus()
  })
  const playDifferences = document.createElement('button')
  playDifferences.type = 'button'
  playDifferences.className = 'play-differences'
  playDifferences.addEventListener('click', async () => {
    if (await commit({ ...progress, view: 'sevenDifferences' })) {
      (conversation.querySelector('button') ?? back).focus()
    }
  })
  const differences = createSevenDifferences(async index => {
    const found = progress.differencesFound ?? []
    if (progress.view !== 'sevenDifferences' || found.length >= requiredDifferences || found.includes(index)) return
    if (await commit({ ...progress, differencesFound: [...found, index] }) && found.length + 1 === requiredDifferences) {
      conversation.querySelector('button')?.focus()
    }
  })
  const laptopPanel = document.createElement('nav')
  laptopPanel.className = 'laptop-controls'
  laptopPanel.setAttribute('aria-label', 'Écrans de l’ordinateur')
  const laptopScreens = [
    ['laptopHome', 'Travail'],
    ['laptopMail', 'Messagerie'],
    ['laptopDocs', 'Documents'],
  ] as const
  const laptopButtons = laptopScreens.map(([view, label]) => {
    const control = document.createElement('button')
    control.type = 'button'
    control.className = view
    control.setAttribute('aria-label', label)
    control.addEventListener('click', () => { void commit({ ...progress, view }) })
    laptopPanel.append(control)
    return { control, view }
  })
  const shortFilm = new Audio(shortFilmAudio)
  shortFilm.preload = 'none'
  let recordingThought = ''
  const playShortFilm = hotspot('laptop-recording', 'Court-métrage', async () => {
    shortFilm.currentTime = 0
    try {
      await shortFilm.play()
      recordingThought = 'Je suis chaud'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      recordingThought = 'Je n’arrive pas à lire cet enregistrement.'
    }
    if (progress.view === 'laptopDocs') render()
  })
  laptopPanel.append(playShortFilm)
  const radiatorImage = new Image()
  radiatorImage.className = 'radiator-cutout'
  radiatorImage.src = radiatorCutout
  radiatorImage.alt = ''

  const clueArt = new Image()
  const clueView = document.createElement('div')
  clueView.className = 'drawer-find'
  clueView.append(clueArt)
  const controls = document.createElement('div')
  controls.className = 'puzzle-controls'
  const puzzleNotice = document.createElement('p')
  puzzleNotice.setAttribute('role', 'status')
  let stopListening: (() => void) | undefined
  let microphoneRequest = 0
  let listening = false
  let knocks = 0
  const inflate = () => {
    if (progress.view === 'ball') void commit({ ...progress, ballInflated: true })
  }
  const manualInflate = button('Gonfler à la main', inflate)
  manualInflate.hidden = true
  const breathe = button('Essayer de le regonfler', async () => {
    if (listening) return
    const request = ++microphoneRequest
    listening = true
    breathe.disabled = true
    const fallback = () => {
      if (request !== microphoneRequest) return
      listening = false
      breathe.disabled = false
      if (progress.view !== 'ball') return
      puzzleNotice.textContent = 'Le ballon n’a pas réagi. Tu peux le gonfler à la main.'
      manualInflate.hidden = false
    }
    try {
      puzzleNotice.textContent = ''
      const stop = await listenForBreath(() => {
        if (request !== microphoneRequest) return
        listening = false
        breathe.disabled = false
        inflate()
      }, fallback)
      if (request === microphoneRequest) stopListening = stop
      else stop()
    } catch {
      fallback()
    }
  })
  const code = document.createElement('input')
  code.inputMode = 'numeric'
  code.maxLength = 3
  code.setAttribute('aria-label', 'Combinaison de la boîte')
  const unlock = button('Essayer le code', async () => {
    if (code.value.trim() !== '674') {
      puzzleNotice.textContent = 'La boîte reste fermée, c’est le mauvais code.'
      return
    }
    if (await commit({ ...progress, boxUnlocked: true })) code.value = ''
  })
  const knock = hotspot('drawer-item radiator-knock', 'Taper sur le radiateur', async () => {
    if (saving || progress.view !== 'radiator') return
    if (!progress.boxUnlocked) {
      puzzleNotice.textContent = 'Il faut le code d’urgence pour utiliser le radiateur.'
      return
    }
    knocks++
    puzzleNotice.textContent = '• '.repeat(knocks)
    if (knocks === dormSignal.knocksRequired) {
      if (!await commit({ ...progress, view: 'corridor' })) {
        knocks = 0
        puzzleNotice.textContent = 'Essaie de nouveau.'
      }
    }
  })
  controls.append(code, unlock, breathe, manualInflate, puzzleNotice)

  const soundEffect = document.createElement('div')
  soundEffect.className = 'lock-sound-effect'
  soundEffect.textContent = dormLockSound.lettering
  soundEffect.setAttribute('aria-hidden', 'true')
  const soundAnnouncement = document.createElement('p')
  soundAnnouncement.className = 'visually-hidden'
  soundAnnouncement.setAttribute('role', 'status')
  const conversation = document.createElement('div')
  conversation.className = 'room-conversation'
  const searchPrompt = document.createElement('p')
  searchPrompt.className = 'search-prompt'
  searchPrompt.setAttribute('role', 'status')
  conversation.tabIndex = -1
  conversation.setAttribute('aria-live', 'polite')
  const tutorial = document.createElement('p')
  tutorial.className = 'dialogue-tutorial'
  tutorial.id = 'room-tutorial'
  drawer.setAttribute('aria-describedby', tutorial.id)

  async function commit(next: DormProgress) {
    if (saving) return false
    saving = true
    saveNotice.textContent = ''
    try {
      await save.write(next)
      progress = next
      render()
      return true
    } catch {
      saveNotice.textContent = 'La progression n’a pas pu être enregistrée. Recharge la page si le jeu est ouvert ailleurs.'
      return false
    } finally {
      saving = false
    }
  }

  const devPanel = dev?.devMode ? dev.createDormDevPanel(step => {
    const checkpoint = newDormProgress()
    if (step === 'dressing') return commit(checkpoint)
    return commit({
      ...checkpoint,
      step,
      view: step === 'foundBox' ? 'desk' : 'room',
      outfit: progress.step === 'dressing'
        ? { top: 't-shirt', bottom: 'jeans', shoes: 'trainers' }
        : progress.outfit,
    })
  }, async () => {
    const sceneIndex = afterDormViews.findIndex(view => view === progress.view)
    const view = afterDormViews[sceneIndex + 1]
    if (!view) return false
    return commit({ ...progress, step: 'foundBox', view })
  }, async () => {
    const previous = dev.previousDormPreview(progress)
    return previous ? commit({ ...progress, ...previous }) : false
  }) : undefined
  if (devPanel) scene.append(devPanel.panel)

  let searchTutorialDeadline: number | undefined
  let showBoxReminder = false
  room.addEventListener('click', () => {
    if (!showBoxReminder) return
    showBoxReminder = false
    conversation.replaceChildren()
  }, true)

  function render() {
    const { step, view, outfit, boxLine } = progress
    const afterDormView = afterDormViews.find(sceneView => sceneView === view)
    const location = afterDormView ? afterDormArt[afterDormView] : undefined
    devPanel?.showStep(step, view !== 'recordingStudio', Boolean(dev?.previousDormPreview(progress)))
    room.classList.toggle('room--after-dorm', Boolean(location))
    cast.hidden = !location
    if (renderedView !== view) {
      cast.replaceChildren()
      if (location) {
        cast.style.setProperty('--backdrop-ratio', String(location.aspectRatio))
        for (const character of location.characters) {
          const figure = document.createElement('div')
          figure.className = 'room-character'
          figure.classList.toggle('room-character--behind-console', 'behindConsole' in character)
          figure.style.left = `${character.x}%`
          figure.style.top = `${character.feet}%`
          figure.style.height = `${character.height}%`
          const image = new Image()
          image.src = character.image
          image.alt = character.name
          figure.append(image)
          cast.append(figure)
        }
      }
    }
    inventoryHint.hidden = !progress.inventory.length || progress.inventoryTutorialSeen === true
    if (inventoryHint.hidden) openInventory.removeAttribute('aria-describedby')
    else openInventory.setAttribute('aria-describedby', inventoryHint.id)
    const inRoom = view === 'room'
    room.classList.toggle('room--base', inRoom)
    const inDeskCloseup = view === 'deskClosed' || view === 'desk' || view === 'middleDrawer' || view === 'bottomDrawer'
    room.classList.toggle('room--desk-closeup', inDeskCloseup)
    room.classList.toggle('room--desk-closed', view === 'deskClosed')
    if (!inRoom) searchPrompt.textContent = ''
    room.classList.toggle('room--jacket', view === 'jacket')
    const collected = progress.inventory.includes('lockbox')
    const investigating = step === 'searching' || step === 'foundBox'
    hint.hidden = !investigating || Boolean(location)
    const found = progress.differencesFound ?? []
    const playingDifferences = view === 'sevenDifferences'
    const solvedDifferences = found.length >= requiredDifferences
    const backgrounds = {
      boardGame: boardGameArt, sevenDifferences: roomArt,
      room: roomArt, jacket: deskArt, deskClosed: deskArt, desk: collected ? emptyDrawerArt : openDrawerArt, box: emptyDrawerArt, boxCode: roomArt,
      middleDrawer: middleArt, notebook: middleArt, bottomDrawer: bottomArt,
      deskFrames: deskFramesArt, bedFrames: bedFramesArt, heart: deskFramesArt,
      ball: roomArt, radiator: radiatorArt,
      rug: rugArt, laptopHome: laptopHomeArt, laptopMail: laptopMailArt, laptopDocs: laptopDocsArt,
    }
    const background = location?.backdrop ?? backgrounds[view as keyof typeof backgrounds]
    backdrop.alt = location?.name ?? ''
    const laptopOpen = laptopScreens.some(([screen]) => screen === view)
    const sendingSignal = view === 'radiator' && progress.boxUnlocked === true
    room.classList.toggle('room--laptop', laptopOpen)
    room.classList.toggle('room--radiator-signal', sendingSignal)
    room.classList.toggle('room--board-game', view === 'boardGame')
    room.classList.toggle('room--differences', playingDifferences)
    const deskObjectsVisible = inRoom || inDeskCloseup
    boardGame.hidden = laptop.hidden = (!deskObjectsVisible && view !== 'jacket') || !investigating
    jacket.hidden = !deskObjectsVisible || !investigating
    jacketPocket.hidden = view !== 'jacket' || progress.inventory.includes('lighter')
    playDifferences.hidden = view !== 'boardGame'
    playDifferences.textContent = solvedDifferences ? 'Voir les 7 différences'
      : found.length ? 'Reprendre les 7 différences' : 'Jouer aux 7 différences'
    differences.panel.hidden = !playingDifferences
    if (playingDifferences) differences.show(found)
    examineRug.hidden = !inRoom || !investigating
    collectJoint.hidden = view !== 'rug' || progress.inventory.includes('joint')
    laptopPanel.hidden = !laptopOpen
    playShortFilm.hidden = view !== 'laptopDocs'
    if (view !== 'laptopDocs' && renderedView === 'laptopDocs') {
      shortFilm.pause()
      recordingThought = ''
    }
    radiatorImage.hidden = !sendingSignal
    for (const { control, view: screen } of laptopButtons) {
      control.hidden = screen === view
      control.classList.toggle('desktop-folder', screen === 'laptopDocs' && view === 'laptopHome')
    }
    if (renderedView !== view) {
      microphoneRequest++
      stopListening?.()
      stopListening = undefined
      listening = false
      breathe.disabled = false
      knocks = 0
    }
    puzzleNotice.textContent = ''
    manualInflate.hidden = true
    const canEnterCode = view === 'boxCode' && !progress.boxUnlocked
    code.hidden = unlock.hidden = !canEnterCode
    breathe.hidden = view !== 'ball' || progress.ballInflated === true
    controls.hidden = !canEnterCode && breathe.hidden && view !== 'radiator'
    flipPhoto.hidden = view !== 'deskFrames'
    radiator.hidden = !inRoom || !investigating
    mattress.hidden = radiator.hidden || progress.inventory.includes('ball')
    knock.hidden = view !== 'radiator'
    inventoryControl.hidden = Boolean(location)
    clueView.hidden = view !== 'heart' && view !== 'ball'
    if (view === 'heart') {
      clueArt.src = heartArt
      clueArt.alt = 'Dos du cadre : le chiffre 4.'
    } else if (view === 'ball') {
      clueArt.src = progress.ballInflated ? inflatedBallArt : ballArt
      clueArt.alt = progress.ballInflated ? 'Ballon gonflé portant le chiffre 7.' : 'Ballon dégonflé.'
    }
    boxImage.src = progress.boxUnlocked ? openBoxArt : items.lockbox.image
    boxImage.alt = progress.boxUnlocked ? 'Boîte ouverte contenant la note REGIS.' : `${dormBox.label}. ${dormBox.symbolsLabel}.`

    room.classList.toggle('room--frames', view === 'deskFrames' || view === 'bedFrames' || view === 'heart')
    inspectNotebook.hidden = view !== 'middleDrawer'
    takeFlashlight.hidden = view !== 'bottomDrawer' || progress.inventory.includes('flashlight')
    notebookView.hidden = view !== 'notebook'
    deskFrames.hidden = !deskObjectsVisible || !investigating
    bedFrames.hidden = !inRoom || !investigating
    if (backdrop.getAttribute('src') !== background) backdrop.src = background
    drawerOpening.hidden = renderedView !== 'room' || !['desk', 'middleDrawer', 'bottomDrawer'].includes(view)
    if (inRoom && renderedView === 'box' && !progress.boxUnlocked) showBoxReminder = true
    renderedView = view
    wardrobe.hidden = !inRoom
    arrow.hidden = step !== 'dressing'
    drawer.hidden = (!inRoom && view !== 'jacket' && view !== 'deskClosed') || !investigating
    back.hidden = inRoom || Boolean(location)
    backArrow.hidden = view !== 'box'
    box.hidden = view !== 'box' && view !== 'boxCode'
    inspectBox.hidden = view !== 'desk' || collected
    soundEffect.hidden = step !== 'heardClick'

    const beat = dormDialogue[step]
    const next = 'next' in beat ? beat.next : undefined
    const top = topArtwork(outfit)
    const portrait = top ? { base: arielArt, clothing: top } : undefined
    const inspectionLines = {
      boxCode: progress.boxUnlocked ? dormSignal.boxLine : 'Une intégrale, un cercle et un cœur. Trois symboles, trois chiffres.',
      middleDrawer: 'Mon carnet de maths ! Il y a une intégrale à la dernière page.',
      notebook: 'Mes vieilles notes de maths.',
      deskFrames: 'J’adore ces photos',
      heart: 'Un 4 derrière la photo !',
      ball: progress.ballInflated ? '' : 'Comment puis-je le regonfler… ?',
      radiator: progress.boxUnlocked ? dormSignal.radiatorLine : 'C’est par ce tuyau que le son passait jusque chez Elie.',
      rug: 'Tiens, j’avais oublié ce joint sous le tapis.',
      laptopHome: '',
      laptopMail: 'C’est qui ce malade ? De quoi il parle ?',
      laptopDocs: recordingThought,
      boardGame: 'Tiens, mon jeu de société. Il y a un jeu des 7 différences à l’intérieur.',
      sevenDifferences: "Bon c'est vraiment pas le moment de faire ca",
      bedFrames: 'J’adore ces photos',
    }
    const line = location ? '' : view in inspectionLines ? inspectionLines[view as keyof typeof inspectionLines]
      : view === 'box' ? progress.boxUnlocked ? dormSignal.boxLine : dormBox.dialogue[boxLine]
      : step === 'foundBox' && collected ? dormBox.roomReminder : beat.line
    const nextBoxLine = view === 'box' && !progress.boxUnlocked && boxLine + 1 < dormBox.dialogue.length
    const update = nextBoxLine ? { boxLine: boxLine + 1 } : inRoom && next ? { step: next } : undefined
    const advance = update ? async () => {
      if (!await commit({ ...progress, ...update })) return
      const focusTarget = conversation.querySelector('button') ?? conversation
      focusTarget.focus()
    } : undefined
    const dialogue = createDialogue('Ariel', line, portrait, advance)
    if (inRoom && step === 'searching' && searchTutorialDeadline === undefined) {
      const duration = 3500
      searchTutorialDeadline = performance.now() + duration
      window.setTimeout(() => {
        if (tutorial.textContent === dormTutorial.search) tutorial.remove()
      }, duration)
    }
    const cue = !inRoom ? undefined : step === 'heardClick' ? dormTutorial.dialogue
      : step === 'searching' && performance.now() < (searchTutorialDeadline ?? 0) ? dormTutorial.search
      : 'narration' in beat ? beat.narration : undefined
    if ((step === 'foundBox' && collected && (inRoom || view === 'desk') && !showBoxReminder)
        || !line || view === 'jacket' || view === 'bottomDrawer' || view === 'deskClosed' || (playingDifferences && !solvedDifferences)) {
      conversation.replaceChildren()
    } else if (cue) {
      tutorial.textContent = cue
      conversation.replaceChildren(tutorial, dialogue)
    } else {
      conversation.replaceChildren(dialogue)
    }
  }

  const wardrobeMenu = createWardrobe(async outfit => {
    const firstConfirmation = progress.step === 'dressing'
    const saved = await commit({ ...progress, outfit, step: firstConfirmation ? 'heardClick' : progress.step })
    if (saved && firstConfirmation) {
      soundAnnouncement.textContent = dormLockSound.announcement
      void clickSound.play().catch(() => {
        // The on-screen sound effect also works with audio off.
      })
    }
    return saved
  })
  wardrobe.addEventListener('click', () => { if (!saving) wardrobeMenu.open(progress.outfit) })
  wardrobeMenu.view.addEventListener('close', () => {
    (conversation.querySelector('button') ?? wardrobe).focus()
  })
  const inventory = createInventory(id => commit({ ...progress, view: id === 'ball' ? 'ball' : 'boxCode' }))
  const openInventory = document.createElement('button')
  openInventory.type = 'button'
  openInventory.setAttribute('aria-label', 'Inventaire')
  const bag = document.createElement('span')
  bag.className = 'inventory-bag'
  bag.setAttribute('aria-hidden', 'true')
  openInventory.append(bag)
  openInventory.setAttribute('aria-haspopup', 'dialog')
  openInventory.className = 'room-inventory'
  const inventoryControl = document.createElement('div')
  inventoryControl.className = 'room-inventory-control'
  const inventoryHint = document.createElement('p')
  inventoryHint.id = 'inventory-hint'
  inventoryHint.className = 'inventory-hint'
  inventoryHint.textContent = 'Touche la sacoche pour ouvrir ton inventaire.'
  const hintDialog = document.createElement('dialog')
  hintDialog.className = 'drawer-picker'
  hintDialog.setAttribute('aria-label', 'Indice')
  const hintText = document.createElement('p')
  hintText.tabIndex = -1
  const hintOptions = document.createElement('div')
  hintOptions.className = 'room-hint-options'
  const hintActions = document.createElement('div')
  hintActions.className = 'room-hint-options'
  let clues: string[] = []
  let clueIndex = 0
  const more = button('Un indice plus précis', () => {
    clueIndex++
    showClue()
  })
  const chooseTopic = button('Changer de piste', showHintTopics)
  hintActions.append(more, chooseTopic, button('Fermer', () => hintDialog.close()))
  hintDialog.append(hintText, hintOptions, hintActions)
  scene.append(hintDialog)

  function showClue() {
    hintText.textContent = clues[clueIndex]
    more.hidden = clueIndex + 1 >= clues.length
    hintText.focus()
  }

  function showHintTopics() {
    const topics = dormHintTopics(progress)
    hintOptions.replaceChildren()
    chooseTopic.hidden = true
    more.hidden = true
    function selectTopic(topic: typeof topics[number]) {
      hintOptions.replaceChildren()
      clues = topic.clues
      clueIndex = 0
      chooseTopic.hidden = topics.length < 2
      showClue()
    }
    if (topics.length === 1) {
      selectTopic(topics[0])
    } else {
      hintText.textContent = 'Sur quelle piste veux-tu un indice ?'
      for (const topic of topics) {
        hintOptions.append(button(topic.label, () => selectTopic(topic)))
      }
      hintText.focus()
    }
  }

  const hint = button('Indice', () => {
    hintDialog.showModal()
    showHintTopics()
  })
  hint.setAttribute('aria-haspopup', 'dialog')
  hintDialog.addEventListener('close', () => hint.focus())
  inventoryControl.append(openInventory, hint, inventoryHint)
  openInventory.addEventListener('click', async () => {
    if (saving || inventory.view.open) return
    if (!inventoryHint.hidden && !await commit({ ...progress, inventoryTutorialSeen: true })) return
    inventory.open(progress.inventory, {
      ball: progress.ballInflated ? inflatedBallArt : undefined,
      lockbox: progress.boxUnlocked ? openBoxArt : undefined,
    })
  })
  inventory.view.addEventListener('close', () => {
    if (progress.view === 'boxCode') (code.hidden ? back : code).focus()
    else openInventory.focus()
  })

  const drawerPicker = createDrawerPicker(choice => {
    if (choice === 'Haut') return commit({ ...progress, step: 'foundBox', view: 'desk' })
    return commit({ ...progress, view: choice === 'Milieu' ? 'middleDrawer' : 'bottomDrawer' })
  })
  drawer.addEventListener('click', () => { if (!saving) drawerPicker.open(!progress.inventory.includes('lockbox'), progress.inventory.includes('flashlight')) })
  drawerPicker.view.addEventListener('close', () => {
    if (progress.view === 'room' || progress.view === 'deskClosed') drawer.focus()
    else if (!inspectBox.hidden) inspectBox.focus()
    else back.focus()
  })
  inspectBox.addEventListener('click', () => { void collectItem('lockbox', 'box') })
  let promptTimeout: number | undefined
  function showRoomPrompt(message: string) {
    clearTimeout(promptTimeout)
    searchPrompt.textContent = message
    promptTimeout = window.setTimeout(() => { searchPrompt.textContent = '' }, 2000)
  }

  async function returnToRoom() {
    const { view, boxLine, boxUnlocked } = progress
    const finishedBoxDialogue = view === 'box' && !boxUnlocked && boxLine + 1 === dormBox.dialogue.length
    const returnFocus = view === 'boardGame' || view === 'sevenDifferences' ? boardGame
      : view === 'jacket' ? jacket
      : laptopScreens.some(([screen]) => screen === view) ? laptop : drawer
    if (!await commit({ ...progress, view: 'room' })) return
    returnFocus.focus()
    if (finishedBoxDialogue) {
      showRoomPrompt('Cherche comment sortir de ta chambre.')
    }
  }
  back.addEventListener('click', () => { void returnToRoom() })

  room.append(backdrop, cast, drawerOpening, wardrobe, drawer, back, inventoryControl, inspectBox, box, clueView, controls, flipPhoto, mattress, radiator, radiatorImage, knock, examineRug, collectJoint, laptop, laptopPanel, boardGame, playDifferences, differences.panel, notebookView, inspectNotebook, takeFlashlight, jacket, jacketPocket, deskFrames, bedFrames, soundEffect, soundAnnouncement, conversation, searchPrompt)
  render()
  scene.prepend(room, wardrobeMenu.view, drawerPicker.view, inventory.view, pickup)
}

void startDormRoom().catch(() => {
  saveNotice.textContent = 'Impossible de lire la sauvegarde de la chambre. Recharge la page pour réessayer.'
})
void registerOfflineShell(document.getElementById('offline-status')!)
