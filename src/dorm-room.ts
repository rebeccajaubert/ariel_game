import boardGameArt from '../generated-art/dorm-room/desk/items/boardgame.webp'
import radiatorCutout from '../generated-art/dorm-room/radiator/radiator.webp'
import laptopDocsArt from '../generated-art/dorm-room/laptop/laptop_doc.webp'
import laptopMailArt from '../generated-art/dorm-room/laptop/laptop_mail.webp'
import laptopHomeArt from '../generated-art/dorm-room/laptop/laptop_home.webp'
import rugArt from '../generated-art/dorm-room/rug/corner_rug_jay.webp'
import hallArt from '../generated-art/hallway/hall_dorm.webp'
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
import { items } from './content/items'
import arielArt from '../generated-art/general/characters/main_character.webp'
import lockClick from './audio/dorm-lock-click.wav?url'
import { dormBox, dormDialogue, dormLockSound, dormTutorial } from './content/dorm-room'
import { topArtwork } from './content/wardrobe'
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
  const box = document.createElement('div')
  box.className = 'drawer-find'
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
    const focusTarget = inventoryHint.hidden ? drawer : openInventory
    focusTarget.focus()
  })
  async function collectItem(id: 'joint' | 'flashlight', view: DormProgress['view']) {
    if (progress.inventory.includes(id)) return
    if (!await commit({ ...progress, view, inventory: [...progress.inventory, id] })) return
    const item = items[id]
    const announcement = `${item.name} ${id === 'flashlight' ? 'ajoutée' : 'ajouté'} à l’inventaire`
    pickupArt.src = item.image
    pickupArt.alt = item.name
    pickup.setAttribute('aria-label', announcement)
    pickupLabel.textContent = announcement + '.'
    pickup.showModal()
    pickupTimeout = window.setTimeout(() => { if (pickup.open) pickup.close() }, 1800)
  }
  const takeFlashlight = hotspot('drawer-item flashlight-hotspot', 'Ramasser la lampe torche', () => {
    void collectItem('flashlight', 'deskClosed')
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

  const flipPhoto = hotspot('drawer-item heart-frame-hotspot', 'Retourner la photo de Violaine', () => {
    confirmAction('Retourner cette photo ?', () => {
      confirmAction('Mes colocataires vont râler si je déplace le cadre. Je le retourne quand même ?', () => {
        void commit({ ...progress, view: 'heart', heartSeen: true })
      })
    })
  })
  const mattress = hotspot('frame-hotspot mattress-hotspot', 'Examiner le matelas sous le lit', () => {
    confirmAction('Mes colocataires vont râler si je déplace le matelas. Je le bouge quand même ?', () => {
      void commit({ ...progress, view: 'ball', inventory: [...progress.inventory, 'ball'] })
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
    control.textContent = label
    control.addEventListener('click', () => { void commit({ ...progress, view }) })
    laptopPanel.append(control)
    return { control, view }
  })
  const laptopMessage = document.createElement('p')
  laptopMessage.className = 'laptop-message'
  laptopMessage.textContent = '« Tu sais ce que j’aime dans ton travail ? Il rend super bien avec mon nom dessus. Je t’enverrai une photo quand ils m’applaudiront. Dommage que tu puisses pas venir voir ça. »'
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
  let knockTimer: number | undefined
  let knocks = 0
  const inflate = () => {
    if (progress.view === 'ball') void commit({ ...progress, ballInflated: true })
  }
  const manualInflate = button('Gonfler à la main', inflate)
  manualInflate.hidden = true
  const breathe = button('Activer le micro', async () => {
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
      puzzleNotice.textContent = 'Micro activé…'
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
    if (code.value.trim() === '674') await commit({ ...progress, boxUnlocked: true })
    else puzzleNotice.textContent = 'La boîte reste fermée, c’est le mauvais code.'
  })
  const knock = hotspot('drawer-item radiator-knock', 'Taper sur le radiateur', () => {
    if (progress.view !== 'radiator') return
    if (!progress.boxUnlocked) {
      puzzleNotice.textContent = 'Il me faut le code d’urgence avant d’appeler Elie.'
      return
    }
    knocks++
    puzzleNotice.textContent = '• '.repeat(knocks)
    clearTimeout(knockTimer)
    knockTimer = window.setTimeout(async () => {
      const sent = knocks
      knocks = 0
      if (progress.view !== 'radiator') return
      if (sent === 4) await commit({ ...progress, view: 'hallway' })
      else puzzleNotice.textContent = 'Aucune réponse. Essaie de nouveau.'
    }, 1050)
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
  }) : undefined
  if (devPanel) scene.append(devPanel.panel)

  function render() {
    const { step, view, outfit, boxLine } = progress
    devPanel?.showStep(step)
    inventoryHint.hidden = !progress.inventory.length || progress.inventoryTutorialSeen === true
    if (inventoryHint.hidden) openInventory.removeAttribute('aria-describedby')
    else openInventory.setAttribute('aria-describedby', inventoryHint.id)
    const inRoom = view === 'room'
    room.classList.toggle('room--base', inRoom)
    room.classList.toggle('room--desk-closed', view === 'deskClosed')
    if (!inRoom) searchPrompt.textContent = ''
    const collected = progress.inventory.includes('lockbox')
    const investigating = step === 'searching' || step === 'foundBox'
    hint.hidden = !investigating
    const found = progress.differencesFound ?? []
    const playingDifferences = view === 'sevenDifferences'
    const solvedDifferences = found.length >= requiredDifferences
    const backgrounds = {
      boardGame: boardGameArt, sevenDifferences: roomArt,
      room: roomArt, deskClosed: deskArt, desk: collected ? emptyDrawerArt : openDrawerArt, box: emptyDrawerArt, boxCode: roomArt,
      middleDrawer: middleArt, notebook: middleArt, bottomDrawer: bottomArt,
      deskFrames: deskFramesArt, bedFrames: bedFramesArt, heart: deskFramesArt,
      ball: roomArt, radiator: radiatorArt, hallway: hallArt,
      rug: rugArt, laptopHome: laptopHomeArt, laptopMail: laptopMailArt, laptopDocs: laptopDocsArt,
    }
    const background = backgrounds[view]
    const laptopOpen = laptopScreens.some(([screen]) => screen === view)
    const sendingSignal = view === 'radiator' && progress.boxUnlocked === true
    room.classList.toggle('room--laptop', laptopOpen)
    room.classList.toggle('room--radiator-signal', sendingSignal)
    room.classList.toggle('room--board-game', view === 'boardGame')
    room.classList.toggle('room--differences', playingDifferences)
    boardGame.hidden = !inRoom || !investigating
    playDifferences.hidden = view !== 'boardGame'
    playDifferences.textContent = solvedDifferences ? 'Voir les 7 différences'
      : found.length ? 'Reprendre les 7 différences' : 'Jouer aux 7 différences'
    differences.panel.hidden = !playingDifferences
    if (playingDifferences) differences.show(found)
    examineRug.hidden = laptop.hidden = !inRoom || !investigating
    collectJoint.hidden = view !== 'rug' || progress.inventory.includes('joint')
    laptopPanel.hidden = !laptopOpen
    laptopMessage.hidden = view !== 'laptopMail'
    radiatorImage.hidden = !sendingSignal
    for (const { control, view: screen } of laptopButtons) {
      control.setAttribute('aria-pressed', String(screen === view))
    }
    if (renderedView !== view) {
      microphoneRequest++
      stopListening?.()
      stopListening = undefined
      listening = false
      breathe.disabled = false
      clearTimeout(knockTimer)
      knocks = 0
    }
    puzzleNotice.textContent = ''
    manualInflate.hidden = true
    const canEnterCode = view === 'boxCode' && !progress.boxUnlocked
    code.hidden = unlock.hidden = !canEnterCode
    breathe.hidden = view !== 'ball' || progress.ballInflated === true
    controls.hidden = !canEnterCode && view !== 'ball' && view !== 'radiator'
    flipPhoto.hidden = view !== 'deskFrames'
    radiator.hidden = !inRoom || !investigating
    mattress.hidden = radiator.hidden || progress.inventory.includes('ball')
    knock.hidden = view !== 'radiator'
    inventoryControl.hidden = view === 'hallway'
    clueView.hidden = view !== 'heart' && view !== 'ball'
    if (view === 'heart') {
      clueArt.src = heartArt
      clueArt.alt = 'Dos du cadre de Violaine : le chiffre 4.'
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
    deskFrames.hidden = !inRoom || !investigating
    bedFrames.hidden = !inRoom || !investigating
    inventoryHint.textContent = progress.inventory[0] === 'ball'
      ? 'Ballon ajouté ! Touche la sacoche pour le retrouver.'
      : progress.inventory[0] === 'flashlight'
      ? 'Lampe ajoutée ! Touche la sacoche pour la retrouver dans ton inventaire.'
      : progress.inventory[0] === 'joint' ? 'Joint ajouté ! Touche la sacoche pour le retrouver dans ton inventaire.'
      : 'Boîte ajoutée ! Touche la sacoche pour la retrouver dans ton inventaire.'
    if (backdrop.getAttribute('src') !== background) backdrop.src = background
    drawerOpening.hidden = renderedView !== 'room' || !['desk', 'middleDrawer', 'bottomDrawer'].includes(view)
    renderedView = view
    wardrobe.hidden = !inRoom
    arrow.hidden = step !== 'dressing'
    drawer.hidden = (!inRoom && view !== 'deskClosed') || !investigating
    back.hidden = inRoom || view === 'hallway'
    box.hidden = view !== 'box' && view !== 'boxCode'
    inspectBox.hidden = view !== 'desk' || collected
    soundEffect.hidden = step !== 'heardClick'

    const beat = dormDialogue[step]
    const next = 'next' in beat ? beat.next : undefined
    const top = topArtwork(outfit)
    const portrait = top ? { base: arielArt, clothing: top } : undefined
    const inspectionLines = {
      boxCode: progress.boxUnlocked ? 'REGIS… Pour notre signal d’urgence, il faut quatre coups.' : 'Une intégrale, un cercle et un cœur. Trois symboles, trois chiffres.',
      middleDrawer: 'Mon carnet de maths ! Il y a une intégrale à la dernière page.',
      notebook: 'Mes vieilles notes de maths.',
      deskFrames: 'C’est la photo de Violaine. Pourquoi est-ce que je pense à ce cœur ?',
      heart: 'Un 4 derrière la photo de Violaine. C’est le chiffre du cœur !',
      ball: progress.ballInflated ? 'Un 7 sur le ballon ! Ce doit être le chiffre du cercle.' : 'Il est dégonflé. Je ne vois pas bien ce qui est écrit dessus.',
      radiator: progress.boxUnlocked ? 'Quatre coups sur le radiateur. Elie devrait reconnaître le signal.' : 'C’est par ce tuyau que le son passait jusque chez Elie.',
      rug: 'Tiens, j’avais oublié ce joint sous le tapis.',
      laptopHome: 'Mon travail est encore ouvert. Tiens, j’ai reçu un message.',
      laptopMail: 'Quelqu’un veut faire passer mon travail pour le sien…',
      laptopDocs: 'Mon dossier Documents. J’y avais gardé un enregistrement.',
      hallway: 'Elie a reconnu le signal et m’a ouvert. Enfin dehors !',
      boardGame: 'Tiens, mon jeu de société. Il y a un jeu des 7 différences à l’intérieur.',
      sevenDifferences: "Bon c'est vraiment pas le moment de faire ca",
      bedFrames: 'Les photos au-dessus de mon lit.',
    }
    const line = view in inspectionLines ? inspectionLines[view as keyof typeof inspectionLines]
      : view === 'box' ? progress.boxUnlocked ? 'REGIS… Pour notre signal d’urgence, il faut quatre coups.' : dormBox.dialogue[boxLine]
      : step === 'foundBox' && collected ? dormBox.roomReminder : beat.line
    const nextBoxLine = view === 'box' && !progress.boxUnlocked && boxLine + 1 < dormBox.dialogue.length
    const returnsToRoom = !inRoom && view !== 'hallway' && !nextBoxLine
    const update = nextBoxLine ? { boxLine: boxLine + 1 } : next ? { step: next } : undefined
    const advance = returnsToRoom ? () => { void returnToRoom(view === 'box') }
      : update ? async () => {
        if (!await commit({ ...progress, ...update })) return
        const focusTarget = conversation.querySelector('button') ?? conversation
        focusTarget.focus()
      } : undefined
    const dialogue = createDialogue('Ariel', line, portrait, advance, returnsToRoom ? 'Retour à la chambre.' : undefined)
    const cue = !inRoom ? undefined : step === 'heardClick' ? dormTutorial.dialogue
      : step === 'searching' ? dormTutorial.search
      : 'narration' in beat ? beat.narration : undefined
    if (view === 'bottomDrawer' || view === 'deskClosed' || (playingDifferences && !solvedDifferences)) {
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
  inventoryHint.textContent = 'Boîte ajoutée ! Touche la sacoche pour la retrouver dans ton inventaire.'
  const hintDialog = document.createElement('dialog')
  hintDialog.className = 'drawer-picker'
  hintDialog.setAttribute('aria-label', 'Indice')
  const hintText = document.createElement('p')
  const explainCode = button('Expliquer le code', () => {
    hintText.textContent = 'Une primitive de 2x + 1 est x² + x. Entre 0 et 2, cela donne 6. Le ballon porte un 7 et la photo un 4. Essaie 674.'
    explainCode.hidden = true
  })
  hintDialog.append(hintText, explainCode, button('Fermer', () => hintDialog.close()))
  scene.append(hintDialog)
  const hint = button('Indice', () => {
    hintText.textContent = currentHint()
    explainCode.hidden = progress.view !== 'boxCode' || !!progress.boxUnlocked || !progress.notebookSeen || !progress.ballInflated || !progress.heartSeen
    hintDialog.showModal()
  })
  function currentHint() {
    if (progress.view === 'sevenDifferences') {
      const found = progress.differencesFound ?? []
      const next = differenceLocations.findIndex((_, index) => !found.includes(index))
      if (found.length >= requiredDifferences || next < 0) return 'Tu as trouvé les sept différences. Retourne à la chambre.'
      const [[x, y]] = differenceLocations[next]
      return `Sur le dessin du haut, compare la zone ${x < 40 ? 'à gauche' : x > 65 ? 'à droite' : 'au centre'}, ${y < 25 ? 'vers le haut' : 'vers le bas'}.`
    }
    if (progress.view === 'ball' && !progress.ballInflated) return 'Active le micro, puis souffle dedans pour gonfler le ballon.'
    if (progress.boxUnlocked) return 'Le mot dans la boîte parle du signal d’urgence. Tape quatre fois sur le radiateur.'
    if (!progress.inventory.includes('lockbox')) return 'Fouille le tiroir du haut du bureau et examine la boîte.'
    if (!progress.notebookSeen) return 'Le symbole de gauche ressemble à une intégrale. Regarde le carnet du tiroir du milieu.'
    if (!progress.ballInflated) return progress.inventory.includes('ball')
      ? 'Reprends le ballon dans ta sacoche pour examiner le deuxième symbole.'
      : 'Pour le deuxième symbole, regarde sous le matelas du lit.'
    if (!progress.heartSeen) return 'Le cœur te rappelle Violaine. Retourne sa photo près du bureau.'
    return 'Ouvre la boîte dans la sacoche. Entre les chiffres du carnet, du ballon et de la photo, dans cet ordre.'
  }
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
  inspectBox.addEventListener('click', async () => {
    if (await commit({ ...progress, view: 'box', inventory: [...new Set([...progress.inventory, 'lockbox' as const])] })) back.focus()
  })
  let promptTimeout: number | undefined
  function showRoomPrompt(message: string) {
    clearTimeout(promptTimeout)
    searchPrompt.textContent = message
    promptTimeout = window.setTimeout(() => { searchPrompt.textContent = '' }, 2000)
  }

  async function returnToRoom(showSearchPrompt = false) {
    const leavingBoardGame = progress.view === 'boardGame' || progress.view === 'sevenDifferences'
    if (!await commit({ ...progress, view: 'room' })) return
    (leavingBoardGame ? boardGame : drawer).focus()
    if (showSearchPrompt) {
      showRoomPrompt('Cherche comment sortir de ta chambre.')
    }
  }
  back.addEventListener('click', () => { void returnToRoom() })

  room.append(backdrop, drawerOpening, wardrobe, drawer, back, inventoryControl, inspectBox, box, clueView, controls, flipPhoto, mattress, radiator, radiatorImage, knock, examineRug, collectJoint, laptop, laptopPanel, laptopMessage, boardGame, playDifferences, differences.panel, notebookView, inspectNotebook, takeFlashlight, deskFrames, bedFrames, soundEffect, soundAnnouncement, conversation, searchPrompt)
  render()
  scene.prepend(room, wardrobeMenu.view, drawerPicker.view, inventory.view, pickup)
}

void startDormRoom().catch(() => {
  saveNotice.textContent = 'Impossible de lire la sauvegarde de la chambre. Recharge la page pour réessayer.'
})
void registerOfflineShell(document.getElementById('offline-status')!)
