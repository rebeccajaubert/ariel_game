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
import { itemIds, items, type ItemId } from './content/items'
import arielArt from '../generated-art/general/characters/main_character.webp'
import lockClick from './audio/dorm-lock-click.wav?url'
import shortFilmAudio from '../visuals/dorm-room/laptop/court-metrage.mp3?url'
import { afterDormViews, corridorDialogue, hallLetterAnswer, hallLetterLines, hallRecap, partyLines, tunnelDialogue, gaveCakeToFlo, sceneConversation, sceneConversations, sceneConversationIds, type SceneConversationId } from './content/after-dorm'
import { afterDormArt, hallMailboxArt, partyRebecca, rebeccaBack } from './game/after-dorm-art'
import { createHuntChallenges } from './game/hunt-challenges'
import { collectionActivityIds, foundActivityIds, foundItemIds, happiness, normalizeAnswer, type CollectionActivityId } from './game/treasure-hunt'
import { dormBox, dormDialogue, dormLockSound, dormSignal, dormTutorial } from './content/dorm-room'
import { topArtwork } from './content/wardrobe'
import { dormHintTopics } from './game/dorm-hints'
import { createDialogue } from './game/dialogue'
import { listenForBreath, requestBreathPermission } from './game/breath'
import { createInventory } from './game/inventory'
import { createDrawerPicker } from './game/drawer-picker'
import { differences as differenceLocations, requiredDifferences } from './content/seven-differences'
import { createSevenDifferences } from './game/seven-differences'
import { createWardrobe } from './game/wardrobe'
import { registerOfflineShell } from './pwa'
import { newDormProgress, openDormSave, type DormProgress } from './save/dorm-room'
import './dorm-room.css'

const scene = document.getElementById('dorm-room')!
const challengeRewards: Partial<Record<SceneConversationId, readonly ItemId[]>> = {
  erwan: ['cake'],
  amin: ['accessKey'],
  barPlayer: ['glasses'],
}
const partyRewards = ['phone', 'usb'] as const
type CollectionId = ItemId | CollectionActivityId
const collectionIds = [...itemIds, ...collectionActivityIds]
const collectionActivities = {
  sevenDifferences: { name: 'Jeu des 7 différences' },
  shortFilm: { name: 'Court-métrage' },
}
const collectionEntries = { ...items, ...collectionActivities }
const collectionLocations = {
  cake: { image: afterDormArt.kitchen.backdrop, x: 29, y: 53, hint: 'Dans la cuisine, Erwan te donne une part quand tu finis sa salade.' },
  accessKey: { image: afterDormArt.recordingStudio.backdrop, x: 85, y: 49, hint: 'Au studio, Amin te rend la clé rouillée après ton freestyle.' },
  glasses: { image: afterDormArt.campusBar.backdrop, x: 24, y: 66, hint: 'Au Campus-bar, résous l’énigme de Colin, à gauche de l’entrée.' },
  phone: { image: afterDormArt.reveal.backdrop, x: partyRebecca.x, y: 57, hint: 'Sur le terrain, Rebecca te rend ton téléphone à la fin de la conversation.' },
  usb: { image: afterDormArt.reveal.backdrop, x: partyRebecca.x, y: 57, hint: 'Sur le terrain, Rebecca te remet la clé USB avec ton téléphone.' },
  lighter: { image: deskArt, x: 40, y: 67, hint: 'Dans la chambre, fouille la poche de la veste sur la chaise du bureau.' },
  ball: { image: roomArt, x: 15, y: 85, hint: 'Dans la chambre, soulève le matelas qui dépasse sous le lit.' },
  joint: { image: rugArt, x: 76, y: 44, hint: 'Dans la chambre, soulève le coin du tapis puis ramasse le joint.' },
  flashlight: { image: bottomArt, x: 61, y: 90, hint: 'Dans le tiroir du bas du bureau.' },
  lockbox: { image: openDrawerArt, x: 61, y: 74, hint: 'Dans le tiroir du haut du bureau.' },
  sevenDifferences: { image: deskArt, x: 81, y: 66, hint: 'Ouvre le jeu de société sur le bureau et trouve les sept différences.' },
  shortFilm: { image: laptopDocsArt, x: 36.5, y: 31, hint: 'Sur l’ordinateur de la chambre, ouvre Documents puis Court-métrage.' },
} satisfies Record<CollectionId, { image: string; x: number; y: number; hint: string }>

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
  const pickupSymbol = document.createElement('span')
  pickupSymbol.setAttribute('aria-hidden', 'true')
  const pickupName = document.createElement('h2')
  pickup.append(pickupArt, pickupSymbol, pickupName, pickupLabel, dismissPickup)
  let pickupTimeout: number | undefined
  pickup.addEventListener('close', () => {
    clearTimeout(pickupTimeout)
    if (progress.sceneDialogue && challengeRewards[progress.sceneDialogue.character]) {
      focusConversation()
      return
    }
    const focusTarget = afterDormViews.some(view => view === progress.view) ? openInventory : progress.view === 'ball' || progress.view === 'jacket' ? back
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
    showPickup(id)
  }
  function showPickup(id: ItemId) {
    const item = items[id]
    const customAnnouncement = id === 'accessKey' ? 'Clé ajoutée à l’inventaire'
      : id === 'glasses' ? 'Lunettes ajoutées à l’inventaire' : undefined
    const announcement = customAnnouncement ?? `${item.name} ${id === 'flashlight' ? 'ajoutée' : 'ajouté'} à l’inventaire`
    const hasContinueStep = id === 'cake' || id === 'accessKey' || id === 'glasses'
    pickupArt.classList.toggle('item-pickup-art--contain', id === 'joint' || id === 'lighter' || hasContinueStep)
    pickupName.hidden = Boolean(item.image)
    pickupName.textContent = item.name
    pickupSymbol.hidden = Boolean(item.image)
    pickupSymbol.dataset.item = id
    pickupSymbol.textContent = 'symbol' in item ? item.symbol : ''
    pickupArt.hidden = !item.image
    if (item.image) pickupArt.src = item.image
    else pickupArt.removeAttribute('src')
    pickupArt.alt = item.name
    pickup.setAttribute('aria-label', announcement)
    pickupLabel.textContent = customAnnouncement ?? (id === 'cake' ? 'Gâteau ajouté à l’inventaire'
      : item.image ? 'Objet ajouté à l’inventaire' : item.description)
    pickup.showModal()
    if (item.image && !hasContinueStep) pickupTimeout = window.setTimeout(() => { if (pickup.open) pickup.close() }, 2200)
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
    if (!progress.shortFilmOpened) void commit({ ...progress, shortFilmOpened: true })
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
  let canListenForBreath = false
  let microphoneRequest = 0
  let listening = false
  let failedInflations = 0
  const signalSteps = Array.from(dormSignal.pattern.matchAll(/[·−]/g),
    ({ index }) => dormSignal.pattern.slice(0, index + 1))
  let knocks = 0
  let corridorTimer: number | undefined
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
    breathe.classList.add('inflation-attempt')
    const endAttempt = () => {
      listening = false
      breathe.disabled = false
      breathe.classList.remove('inflation-attempt')
    }
    const fallback = () => {
      if (request !== microphoneRequest) return
      endAttempt()
      failedInflations++
      manualInflate.hidden = failedInflations < 6
    }
    // Keep the click visible even when the microphone fails immediately.
    const unavailable = () => window.setTimeout(fallback, 400)
    if (!canListenForBreath) {
      unavailable()
      return
    }
    try {
      const stop = await listenForBreath(() => {
        if (request !== microphoneRequest) return
        endAttempt()
        inflate()
      }, fallback)
      if (request === microphoneRequest) stopListening = stop
      else stop()
    } catch {
      unavailable()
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
  code.enterKeyHint = 'go'
  code.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && !saving) {
      event.preventDefault()
      unlock.click()
    }
  })
  const knock = hotspot('drawer-item radiator-knock', 'Taper sur le radiateur', () => {
    if (saving || progress.view !== 'radiator') return
    if (!progress.boxUnlocked) {
      puzzleNotice.textContent = 'Il faut le code d’urgence pour utiliser le radiateur.'
      return
    }
    if (knocks === signalSteps.length) return
    const signal = document.createElement('span')
    signal.setAttribute('aria-hidden', 'true')
    signal.textContent = signalSteps[knocks++]
    puzzleNotice.replaceChildren(signal)
    const count = document.createElement('span')
    count.className = 'visually-hidden'
    count.textContent = knocks === 1 ? '1 coup' : knocks + ' coups'
    puzzleNotice.append(count)
    if (knocks === signalSteps.length) {
      corridorTimer = window.setTimeout(async () => {
        if (!await commit({ ...progress, view: 'corridor', corridorBeat: corridorDialogue[0].id })) {
          knocks = 0
          puzzleNotice.textContent = 'Essaie de nouveau.'
        }
      }, 800)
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
      if (afterDormViews.some(view => view === next.view) && next.inventory.includes('lockbox')) {
        next = { ...next, inventory: next.inventory.filter(item => item !== 'lockbox') }
      }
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

  async function goToScene(view: typeof afterDormViews[number], inventory = progress.inventory) {
    return commit({ ...progress, step: 'foundBox', view, inventory, corridorBeat: undefined, sceneDialogue: undefined })
  }

  function focusConversation() {
    (conversation.querySelector('button') ?? conversation).focus()
  }

  const challenge = createHuntChallenges(
    () => progress,
    update => commit({ ...progress, ...update }),
    (character, update) => {
      const inventory = [...progress.inventory]
      for (const reward of challengeRewards[character] ?? []) if (!inventory.includes(reward)) inventory.push(reward)
      return commit({
        ...progress, ...update, inventory,
        completedConversations: sceneConversations[character].length === 1
          ? [...(progress.completedConversations ?? []), character] : progress.completedConversations,
        challenges: [...(progress.challenges ?? []), character],
        sceneDialogue: { character, beat: sceneConversations[character][0].id },
      })
    },
    character => {
      const [reward] = challengeRewards[character] ?? []
      if (reward) showPickup(reward)
    },
    () => ({ base: arielArt, clothing: topArtwork(progress.outfit) }),
  )
  challenge.view.addEventListener('close', () => {
    if (progress.sceneDialogue && !pickup.open) focusConversation()
  })

  async function talkTo(character: SceneConversationId) {
    if (saving) return
    const solved = progress.challenges ?? []
    const lines = sceneConversation(character, solved.includes(character))
    if (!lines) {
      challenge.open(character)
      return
    }
    if (progress.sceneDialogue?.character !== character
        && !await commit({ ...progress, sceneDialogue: { character, beat: lines[0].id } })) return
    focusConversation()
  }

  const sceneExit = hotspot('room-scene-exit', '', () => {
    const index = afterDormViews.findIndex(view => view === progress.view)
    if (index < 0 || sceneExit.hidden) return
    const exit = afterDormArt[afterDormViews[index]].exit
    const next = afterDormViews[index + 1]
    if (!exit || !next) return
    confirmAction(exit.question, async () => {
      if (await goToScene(next)) (cast.querySelector('button') ?? conversation).focus()
    })
  })
  const mailbox = document.createElement('dialog')
  mailbox.className = 'hunt-dialog hall-mailbox'
  mailbox.setAttribute('aria-label', 'Boîte aux lettres d’Ariel')
  const mailArt = new Image()
  const mailPuzzle = document.createElement('div')
  mailPuzzle.className = 'hall-mailbox-puzzle'
  const fragments = document.createElement('div')
  fragments.className = 'hall-mailbox-fragments'
  fragments.tabIndex = -1
  fragments.setAttribute('role', 'img')
  fragments.setAttribute('aria-label', 'Fragments imprimés')
  for (const line of hallLetterLines) {
    const row = document.createElement('div')
    row.setAttribute('aria-hidden', 'true')
    for (const half of ['upper', 'lower']) {
      const strip = document.createElement('div')
      strip.className = 'hall-mailbox-strip hall-mailbox-strip--' + half
      const glyphs = document.createElement('span')
      glyphs.textContent = line.toLocaleUpperCase('fr')
      strip.append(glyphs)
      row.append(strip)
    }
    fragments.append(row)
  }
  const mailSolution = document.createElement('p')
  mailSolution.tabIndex = -1
  mailSolution.textContent = hallLetterAnswer
  mailPuzzle.append(fragments, mailSolution)
  const mailCloseup = document.createElement('div')
  mailCloseup.className = 'hall-mailbox-art'
  mailCloseup.append(mailArt, mailPuzzle)
  const mailHint = document.createElement('details')
  mailHint.className = 'hall-mailbox-hint'
  const hintLabel = document.createElement('summary')
  hintLabel.textContent = 'Indice'
  const mailHintText = document.createElement('p')
  mailHintText.textContent = 'Pour reconstituer les lettres, retourne les deux bandes de chaque ligne dans des sens différents.'
  mailHint.append(hintLabel, mailHintText)
  const mailForm = document.createElement('form')
  const mailAnswer = document.createElement('input')
  mailAnswer.type = 'text'
  mailAnswer.placeholder = 'Message déchiffré'
  mailAnswer.setAttribute('aria-label', 'Message déchiffré')
  mailAnswer.autocomplete = 'off'
  mailAnswer.spellcheck = false
  mailAnswer.required = true
  const verify = document.createElement('button')
  verify.type = 'submit'
  verify.textContent = 'Vérifier'
  const mailFeedback = document.createElement('p')
  mailFeedback.setAttribute('role', 'status')
  mailForm.append(mailAnswer, verify, mailFeedback)
  mailForm.addEventListener('submit', event => {
    event.preventDefault()
    if (normalizeAnswer(mailAnswer.value) !== normalizeAnswer(hallLetterAnswer)) {
      mailFeedback.textContent = 'Message incorrect.'
      return
    }
    mailForm.hidden = true
    mailHint.hidden = true
    fragments.hidden = true
    mailSolution.hidden = false
    mailSolution.focus()
  })
  const readLetter = button('Lire la lettre', () => {
    if (!progress.hallLetterOpened) void commit({ ...progress, hallLetterOpened: true })
    mailArt.src = hallMailboxArt.letter
    mailArt.alt = ''
    fragments.hidden = false
    mailSolution.hidden = true
    mailPuzzle.hidden = false
    mailHint.open = false
    mailHint.hidden = false
    mailForm.hidden = false
    mailForm.reset()
    mailFeedback.textContent = ''
    readLetter.hidden = true
    fragments.focus()
  })
  const returnToHall = button('Retour au hall', () => mailbox.close())
  mailbox.append(mailHint, mailCloseup, readLetter, mailForm, returnToHall)
  const mailboxes = hotspot('room-scene-hotspot', 'Boîtes aux lettres bleues', () => {
    if (mailboxes.hidden || mailbox.open) return
    mailArt.src = hallMailboxArt.mailbox
    mailArt.alt = 'Une enveloppe dans la boîte aux lettres bleue ouverte'
    mailPuzzle.hidden = true
    mailHint.hidden = true
    mailForm.hidden = true
    readLetter.hidden = false
    mailbox.showModal()
  })
  const [mailLeft, mailTop, mailWidth, mailHeight] = hallMailboxArt.bounds
  Object.assign(mailboxes.style, {
    left: `${mailLeft}%`, top: `${mailTop}%`, width: `${mailWidth}%`, height: `${mailHeight}%`,
  })
  mailbox.addEventListener('close', () => {
    if (!mailboxes.hidden) mailboxes.focus()
  })
  const routePanel = document.createElement('section')
  routePanel.className = 'hunt-route'
  routePanel.setAttribute('aria-label', 'Objectif de la scène')
  const collection = document.createElement('dialog')
  collection.className = 'hunt-dialog hunt-collection'
  collection.setAttribute('aria-labelledby', 'collection-title')
  const collectionTitle = document.createElement('h2')
  collectionTitle.id = 'collection-title'
  collectionTitle.textContent = 'Objets trouvés'
  const collectionSummary = document.createElement('p')
  const collectionList = document.createElement('ul')
  const collectionDetail = document.createElement('div')
  const closeCollection = button('Fermer', () => collection.close())
  collection.append(collectionTitle, collectionSummary, collectionList, collectionDetail, closeCollection)

  function showCollectionLocation(id: CollectionId, trigger: HTMLButtonElement) {
    const location = collectionLocations[id]
    const figure = document.createElement('figure')
    const picture = document.createElement('div')
    picture.className = 'hunt-collection-picture'
    const image = new Image()
    image.src = location.image
    image.alt = `Emplacement de l’objet « ${collectionEntries[id].name} »`
    const marker = document.createElement('span')
    marker.className = 'hunt-collection-marker'
    marker.setAttribute('aria-hidden', 'true')
    marker.style.left = `${location.x}%`
    marker.style.top = `${location.y}%`
    picture.append(image, marker)
    const caption = document.createElement('figcaption')
    caption.textContent = location.hint
    figure.append(picture, caption)
    const back = button('Retour aux objets', () => {
      collectionDetail.replaceChildren()
      collectionTitle.textContent = 'Objets trouvés'
      collectionSummary.hidden = collectionList.hidden = false
      trigger.focus()
    })
    collectionTitle.textContent = collectionEntries[id].name
    collectionSummary.hidden = collectionList.hidden = true
    collectionDetail.replaceChildren(figure, back)
    back.focus()
  }

  function openCollection(found: readonly CollectionId[]) {
    collectionDetail.replaceChildren()
    collectionTitle.textContent = 'Objets trouvés'
    collectionSummary.hidden = collectionList.hidden = false
    collectionSummary.textContent = found.length === collectionIds.length
      ? 'Tous les objets ont été trouvés !'
      : `${found.length} / ${collectionIds.length}`
    collectionList.replaceChildren(...collectionIds.map(id => {
      const row = document.createElement('li')
      const name = document.createElement('span')
      const status = document.createElement('span')
      name.textContent = collectionEntries[id].name
      const foundItem = found.includes(id)
      status.textContent = foundItem ? 'Trouvé' : 'Manquant'
      const actions = document.createElement('div')
      actions.append(status)
      if (!foundItem) {
        const locationButton = button('Voir où', () => showCollectionLocation(id, locationButton))
        locationButton.setAttribute('aria-label', `Voir où trouver : ${collectionEntries[id].name}`)
        actions.append(locationButton)
      }
      row.append(name, actions)
      return row
    }))
    collection.showModal()
  }

  function renderRoute(view: DormProgress['view'], canLeave: boolean) {
    routePanel.replaceChildren()
    if (view === 'undergroundTunnels' && progress.tunnelBeat === 'unconscious') {
      routePanel.append(button('Reprendre connaissance', async () => {
        if (await goToScene('reveal')) focusConversation()
      }))
    } else if (view === 'reveal' && canLeave) {
      const found = [...foundItemIds(progress), ...foundActivityIds(progress)]
      const collectionButton = button(`Objets trouvés ${found.length} / ${collectionIds.length}`, () => openCollection(found))
      collectionButton.setAttribute('aria-haspopup', 'dialog')
      const result = document.createElement('strong')
      result.textContent = `Bonheur d’Ariel : ${happiness(progress)} sur 10`
      routePanel.append(collectionButton, result, button('Rejouer', () => {
        confirmAction('Recommencer et effacer cette partie ?', async () => {
          if (await commit(newDormProgress())) {
            searchTutorialDeadline = undefined
            focusConversation()
          }
        })
      }))
    }
    if (canLeave && !sceneExit.hidden && view !== 'corridor' && view !== 'hallway') {
      const label = sceneExit.getAttribute('aria-label') ?? 'Continuer'
      const exitShortcut = button(label, () => sceneExit.click())
      exitShortcut.setAttribute('aria-label', `Continuer · ${label}`)
      routePanel.append(exitShortcut)
    }
    routePanel.hidden = !routePanel.childElementCount
  }

  function devSceneItems(view: typeof afterDormViews[number] | undefined): ItemId[] {
    if (!view) return ['ball', 'flashlight', 'joint', 'lighter']
    const rewards = sceneConversationIds[view].flatMap(character => challengeRewards[character] ?? [])
    if (view === 'reveal') rewards.push(...partyRewards)
    return rewards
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
    const currentScene = afterDormViews[sceneIndex]
    const nextScene = afterDormViews[sceneIndex + 1]
    const rewards = devSceneItems(currentScene).filter(id => id !== 'cake' || !gaveCakeToFlo(progress.tunnelBeat))
    const inventory = [...new Set([...progress.inventory, ...rewards])]
    if (nextScene) return goToScene(nextScene, inventory)
    return inventory.length > progress.inventory.length && commit({ ...progress, inventory })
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
    const partyBeat = Math.max(1, progress.partyBeat ?? 0)
    const partyFinished = partyBeat > partyLines.length
    const partyLine = view === 'reveal' ? partyLines[partyBeat - 1] : undefined
    const rebeccaFacing = partyLines.slice(0, partyBeat).some(line => line.speaker === 'Rebecca')
    devPanel?.showStep(step, view !== 'reveal' || devSceneItems('reveal').some(item => !progress.inventory.includes(item)),
      Boolean(dev?.previousDormPreview(progress)))
    room.classList.toggle('room--after-dorm', Boolean(location))
    if (view === 'reveal') backdrop.setAttribute('aria-description', 'Banderole : Felicitations Docteur Offenstadt')
    else backdrop.removeAttribute('aria-description')
    room.classList.toggle('room--tunnels', view === 'undergroundTunnels')
    cast.hidden = !location
    if (renderedView !== view) {
      room.classList.toggle('room--reveal-waking', view === 'reveal' && partyBeat === 1)
      cast.replaceChildren()
      if (location) {
        cast.style.setProperty('--backdrop-ratio', String(location.aspectRatio))
        for (const character of location.characters) {
          const figure = document.createElement('div')
          figure.className = 'room-character'
          if (view === 'recordingStudio') figure.classList.add('room-character--behind-studio-table')
          figure.style.left = `${character.x}%`
          figure.style.top = `${character.feet}%`
          figure.style.height = `${character.height}%`
          const image = new Image()
          if (character === partyRebecca) image.className = 'party-rebecca'
          else {
            image.src = character.image
            image.alt = character.label
          }
          figure.append(image)
          if (view === 'reveal') figure.style.zIndex = String(character.feet)
          if (character.conversation || view === 'corridor') {
            const talk = button(`Parler à ${character.label}`, () => {
              if (character.conversation) void talkTo(character.conversation)
              else focusConversation()
            })
            talk.className = 'room-character-talk'
            talk.title = talk.textContent
            figure.append(talk)
          }
          cast.append(figure)
        }
        if (view === 'hallway') cast.append(mailboxes)
        if (location.exit) {
          const [left, top, width, height] = location.exit.bounds
          sceneExit.setAttribute('aria-label', location.exit.label)
          sceneExit.classList.toggle('corridor-stairs', view === 'corridor')
          Object.assign(sceneExit.style, {
            left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`,
          })
          cast.append(sceneExit)
        }
      }
    }
    const revealCharacter = cast.querySelector<HTMLImageElement>('.party-rebecca')
    if (revealCharacter) {
      const source = rebeccaFacing ? partyRebecca.image : rebeccaBack
      if (revealCharacter.getAttribute('src') !== source) revealCharacter.src = source
      revealCharacter.alt = rebeccaFacing ? partyRebecca.label : 'Personne en capuche'
    }
    inventoryHint.hidden = Boolean(location) || !progress.inventory.length || progress.inventoryTutorialSeen === true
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
    hint.hidden = view !== 'undergroundTunnels' && (!investigating || Boolean(location))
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
    if (renderedView !== view || (view === 'ball' && progress.ballInflated)) {
      microphoneRequest++
      stopListening?.()
      stopListening = undefined
      listening = false
      breathe.disabled = false
      breathe.classList.remove('inflation-attempt')
      window.clearTimeout(corridorTimer)
      knocks = 0
    }
    if (!knocks) puzzleNotice.textContent = ''
    const canEnterCode = view === 'boxCode' && !progress.boxUnlocked
    code.hidden = unlock.hidden = !canEnterCode
    breathe.hidden = view !== 'ball' || progress.ballInflated === true
    manualInflate.hidden = breathe.hidden || failedInflations < 6
    controls.hidden = !canEnterCode && breathe.hidden && view !== 'radiator'
    flipPhoto.hidden = view !== 'deskFrames'
    radiator.hidden = !inRoom || !investigating
    mattress.hidden = radiator.hidden || progress.inventory.includes('ball')
    knock.hidden = view !== 'radiator'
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
    const corridorIndex = corridorDialogue.findIndex(beat => beat.id === progress.corridorBeat)
    const corridorBeat = view === 'corridor' ? corridorDialogue[Math.max(0, corridorIndex)] : undefined
    const nextCorridorBeat = corridorBeat ? corridorDialogue[Math.max(0, corridorIndex) + 1] : undefined
    const tunnelIndex = tunnelDialogue.findIndex(beat => beat.id === progress.tunnelBeat)
    const tunnelBeat = view === 'undergroundTunnels' ? tunnelDialogue[Math.max(0, tunnelIndex)] : undefined
    const nextTunnelBeat = tunnelBeat && tunnelBeat.id !== 'bribe'
      ? tunnelDialogue[Math.max(0, tunnelIndex) + 1] : undefined
    const blackout = tunnelBeat?.id === 'ambush' || tunnelBeat?.id === 'struggle' || tunnelBeat?.id === 'unconscious'
    room.classList.toggle('room--blackout', blackout)
    openInventory.hidden = blackout
    if (tunnelBeat) {
      const [flo, meriadec] = cast.querySelectorAll<HTMLElement>('.room-character')
      flo.hidden = tunnelBeat.id === 'alone' || (tunnelBeat.id !== 'accepted' && gaveCakeToFlo(tunnelBeat.id))
      meriadec.hidden = tunnelBeat.id !== 'recognition'
    }
    const active = progress.sceneDialogue
    const solved = active !== undefined && progress.challenges?.includes(active.character) === true
    const activeConversation = active && sceneConversation(active.character, solved)
    const sceneIndex = activeConversation?.findIndex(beat => beat.id === active?.beat) ?? -1
    const sceneBeat = activeConversation?.[sceneIndex]
    const nextSceneBeat = sceneBeat ? activeConversation?.[sceneIndex + 1] : undefined
    const currentCharacter = location?.characters.find(character =>
      character.conversation && character.conversation === active?.character)
    const completed = progress.completedConversations ?? []
    const canLeave = Boolean(afterDormView && (view === 'corridor'
      ? corridorBeat?.id === 'investigate'
      : view === 'reveal' ? partyFinished
      : view === 'campusBar' ? completed.includes('salva')
      : sceneConversationIds[afterDormView].every(id => completed.includes(id))))
    sceneExit.hidden = !location?.exit || (!canLeave && view !== 'hallway')
    mailboxes.hidden = view !== 'hallway'
    renderRoute(view, canLeave)

    const inspectionLines = {
      boxCode: progress.boxUnlocked ? dormSignal.boxLine : '',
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
    const showHallRecap = view === 'hallway' && canLeave && !nextSceneBeat
    const showMailboxRecap = progress.hallRecapContinued && !progress.hallLetterOpened
    const line = showHallRecap ? hallRecap[showMailboxRecap ? 1 : 0] : corridorBeat ? corridorBeat.line : tunnelBeat ? tunnelBeat.line : partyLine ? partyLine.line : location ? sceneBeat?.line ?? ''
      : view in inspectionLines ? inspectionLines[view as keyof typeof inspectionLines]
      : view === 'box' ? progress.boxUnlocked ? dormSignal.boxLine : dormBox.dialogue[boxLine]
      : step === 'foundBox' && collected ? dormBox.roomReminder : beat.line
    const nextBoxLine = view === 'box' && !progress.boxUnlocked && boxLine + 1 < dormBox.dialogue.length
    let update: Partial<DormProgress> | undefined
    if (showHallRecap && !progress.hallRecapContinued && !progress.hallLetterOpened) {
      update = { hallRecapContinued: true }
    } else if (active && nextSceneBeat) {
      update = { sceneDialogue: { character: active.character, beat: nextSceneBeat.id } }
      if (solved && !activeConversation?.[sceneIndex + 2] && !completed.includes(active.character)) {
        update.completedConversations = [...completed, active.character]
      }
    } else if (partyLine) {
      update = { partyBeat: partyBeat + 1 }
      if ('returnsItems' in partyLine && partyLine.returnsItems) {
        update.inventory = [...new Set([...progress.inventory, ...partyRewards])]
      }
    } else if (nextTunnelBeat) update = { tunnelBeat: nextTunnelBeat.id }
    else if (nextCorridorBeat) update = { corridorBeat: nextCorridorBeat.id }
    else if (nextBoxLine) update = { boxLine: boxLine + 1 }
    else if (inRoom && next) update = { step: next }

    const openChallenge = active && sceneBeat && !nextSceneBeat && !solved ? () => {
      if (!challenge.view.open) challenge.open(active.character)
    } : undefined
    const advance = update ? async () => {
      if (await commit({ ...progress, ...update })) {
        if (update.tunnelBeat === 'unconscious' || update.partyBeat === partyLines.length + 1) routePanel.querySelector('button')?.focus()
        else focusConversation()
      }
    } : openChallenge
    const actor = corridorBeat?.speaker === 'Elie' ? afterDormArt.corridor.characters[0]
      : tunnelBeat?.speaker === 'npc' ? afterDormArt.undergroundTunnels.characters[0]
      : partyLine ? location?.characters.find(character => character.name === partyLine.speaker)
      : sceneBeat?.speaker === 'npc' ? currentCharacter : undefined
    const speaker = partyLine ? partyLine.speaker : actor?.name ?? 'Ariel'
    const speakerPortrait = actor ? { base: actor.portrait ?? actor.image } : speaker === 'Ariel' ? portrait : undefined
    const challengeLabel = active?.character === 'erwan' ? 'Voir l’assiette.'
      : active?.character === 'laura' ? 'Prendre la console.'
      : active?.character === 'salva' ? 'Jouer au beer pong.'
      : active?.character === 'amin' ? 'Commencer le freestyle.' : 'Ouvrir l’énigme.'
    const dialogue = createDialogue(speaker, line, speakerPortrait, advance,
      openChallenge ? challengeLabel : undefined)
    dialogue.classList.toggle('dialogue--npc', Boolean(actor))
    dialogue.classList.toggle('dialogue--group', speaker === 'Tous')
    dialogue.classList.toggle('dialogue--hall-recap', showHallRecap)
    if (actor && active?.character === 'amin') dialogue.classList.add('dialogue--amin')
    if (actor?.name === 'Aurel') dialogue.classList.add('dialogue--aurel')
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
  const inventory = createInventory(id => afterDormViews.some(view => view === progress.view) ? Promise.resolve(false)
    : commit({ ...progress, view: id === 'ball' ? 'ball' : 'boxCode' }))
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
    }, progress.view === 'undergroundTunnels' && progress.tunnelBeat === 'bribe' ? {
      item: 'cake', label: 'Donner le gâteau à Flo', use: () => commit({
        ...progress, tunnelBeat: 'accepted', inventory: progress.inventory.filter(id => id !== 'cake'),
      }),
    } : undefined)
  })
  inventory.view.addEventListener('close', () => {
    if (progress.view === 'boxCode') (code.hidden ? back : code).focus()
    else if (progress.view === 'undergroundTunnels' && progress.tunnelBeat === 'accepted') focusConversation()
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

  room.append(backdrop, cast, drawerOpening, wardrobe, drawer, back, inventoryControl, inspectBox, box, clueView, controls, flipPhoto, mattress, radiator, radiatorImage, knock, examineRug, collectJoint, laptop, laptopPanel, boardGame, playDifferences, differences.panel, notebookView, inspectNotebook, takeFlashlight, jacket, jacketPocket, deskFrames, bedFrames, soundEffect, soundAnnouncement, conversation, searchPrompt, routePanel)
  render()
  scene.prepend(room, wardrobeMenu.view, drawerPicker.view, inventory.view, pickup, challenge.view, collection, mailbox)
  if (progress.view === 'kitchen' && progress.sceneDialogue?.character === 'erwan'
      && progress.sceneDialogue.beat === 'health' && progress.saladBitesTaken) {
    challenge.open('erwan')
  }
  if (!progress.ballInflated) {
    void requestBreathPermission().then(allowed => { canListenForBreath = allowed })
  }
}

void startDormRoom().catch(() => {
  saveNotice.textContent = 'Impossible de lire la sauvegarde de la chambre. Recharge la page pour réessayer.'
})
void registerOfflineShell(document.getElementById('offline-status')!)
