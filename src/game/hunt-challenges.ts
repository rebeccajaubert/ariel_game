import saladArt from '../../generated-art/kitchen/salade-erwan.webp'
import battleArt from '../../generated-art/kitchen/console-combat.webp'
import movesArt from '../../generated-art/kitchen/console-attaques.webp'
import fireArt from '../../generated-art/kitchen/console-lance-flamme.webp'
import victoryArt from '../../generated-art/kitchen/console-victoire.webp'
import { recamanPuzzle, riddles, saladBitesRequired, type SceneConversationId } from '../content/after-dorm'
import type { DormProgress } from '../save/dorm-room'
import { createDialogue, type Portrait } from './dialogue'
import { acceptsVerse, normalizeAnswer } from './treasure-hunt'
import { listenForVoice, voiceGoal } from './voice'

export function createHuntChallenges(
  getProgress: () => DormProgress,
  save: (update: Partial<DormProgress>) => Promise<boolean>,
  solved: (character: SceneConversationId, update?: Partial<DormProgress>) => Promise<boolean>,
  onComplete: (character: SceneConversationId) => void,
  getArielPortrait: () => Portrait,
) {
  const view = document.createElement('dialog')
  view.className = 'hunt-dialog'
  view.setAttribute('aria-labelledby', 'hunt-title')
  const title = document.createElement('h2')
  title.id = 'hunt-title'
  const body = document.createElement('div')
  const status = document.createElement('div')
  status.setAttribute('role', 'status')
  const controls = document.createElement('div')
  controls.className = 'hunt-actions'
  const close = button('Fermer', () => view.close())
  view.append(title, body, status, controls, close)

  let stopAudio: (() => void) | undefined
  let audioRequest = 0
  let challenge = 0
  let pending = false

  function cancelAudio() {
    audioRequest++
    stopAudio?.()
    stopAudio = undefined
  }
  view.addEventListener('close', () => { if (!view.open) cancelAudio() })
  window.addEventListener('pagehide', cancelAudio)

  async function complete(character: SceneConversationId, update?: Partial<DormProgress>, beforeClose?: () => Promise<void>) {
    if (pending) return
    pending = true
    const active = challenge
    const saved = await solved(character, update)
    if (saved) await beforeClose?.()
    pending = false
    if (active !== challenge) return
    if (saved) {
      cancelAudio()
      view.close()
      onComplete(character)
    } else status.textContent = 'La progression n’a pas été enregistrée. Réessaie.'
  }

  function showRiddle(character: keyof typeof riddles) {
    const riddle = riddles[character]
    title.textContent = `L’énigme d’${riddle.name}`
    body.append(paragraph(riddle.question))
    const input = document.createElement('input')
    input.setAttribute('aria-label', 'Ta réponse')
    input.maxLength = 100
    input.autocomplete = 'off'
    input.enterKeyHint = 'go'
    const form = document.createElement('form')
    function answer(value: string) {
      const attempt = normalizeAnswer(value)
      if (riddle.answers.some(answer => normalizeAnswer(answer) === attempt)) void complete(character)
      else status.textContent = riddle.wrong
    }
    const submit = button('Répondre', () => {})
    submit.type = 'submit'
    form.append(input, submit)
    form.addEventListener('submit', event => { event.preventDefault(); answer(input.value) })
    body.append(form)
    const hint = hintButton(riddle.hints)
    const choose = button('Voir les choix', () => {
      choose.remove()
      for (const option of riddle.options) controls.append(button(option, () => answer(option)))
    })
    controls.append(hint, choose)
  }

  function showRecaman() {
    title.textContent = 'L’énigme de Colin'
    const form = document.createElement('form')
    form.className = 'hunt-sequence'
    const inputs = ['Premier nombre', 'Deuxième nombre'].map(name => {
      const label = document.createElement('label')
      label.textContent = name
      const input = document.createElement('input')
      input.type = 'number'
      input.min = '0'
      input.required = true
      input.inputMode = 'numeric'
      label.append(input)
      form.append(label)
      return input
    })
    const submit = button('Vérifier', () => {})
    submit.type = 'submit'
    form.append(submit)
    form.addEventListener('submit', event => {
      event.preventDefault()
      if (recamanPuzzle.answer.every((number, index) => inputs[index].valueAsNumber === number)) {
        void complete('barPlayer')
      } else {
        status.textContent = 'Ces deux nombres ne complètent pas la suite. Réessaie !'
      }
    })
    const terms = paragraph(recamanPuzzle.terms.join(', ') + ', …, …')
    terms.className = 'hunt-sequence-terms'
    const hints = document.createElement('div')
    hints.setAttribute('aria-live', 'polite')
    body.append(paragraph('Complète les deux prochains termes.'), terms, form, hints)
    controls.append(hintButton(recamanPuzzle.hints, text => hints.append(paragraph(text))))
  }

  function hintButton(hints: readonly string[], reveal = (text: string) => { status.textContent = text }) {
    let index = 0
    const hint = button('Indice', () => {
      reveal(hints[index++])
      hint.textContent = 'Un autre indice'
      hint.disabled = index === hints.length
    })
    return hint
  }

  function showSalad() {
    title.textContent = 'La salade d’Erwan'
    body.append(paragraph('Touche la salade pour la manger.'))
    let bites = getProgress().saladBitesTaken ?? 0
    const portions = ['50%', '27%', '20%', '13%', '0%']
    const art = new Image()
    art.src = saladArt
    art.alt = ''
    art.draggable = false

    function showPortion() {
      art.style.clipPath = `circle(${portions[bites]} at 50% 50%)`
    }

    const plate = button('', async () => {
      if (pending) return
      status.textContent = ''
      if (bites + 1 === saladBitesRequired) {
        await complete('erwan', { saladBitesTaken: 0 }, async () => {
          bites++
          showPortion()
          plate.setAttribute('aria-label', 'Assiette vide')
          await new Promise(resolve => window.setTimeout(resolve, 450))
        })
        return
      }

      pending = true
      const saved = await save({ saladBitesTaken: bites + 1 })
      pending = false
      if (saved) {
        bites++
        showPortion()
      } else status.textContent = 'La progression n’a pas été enregistrée. Réessaie.'
    })
    plate.className = 'hunt-salad-plate'
    plate.setAttribute('aria-label', 'Manger une bouchée de salade')
    plate.append(art)
    showPortion()
    body.append(plate)
  }

  function showBattle() {
    title.textContent = 'La console de Laura'
    const screen = document.createElement('div')
    screen.className = 'hunt-battle'
    const opening = new Image()
    opening.src = battleArt
    opening.alt = 'Pyroli face à Rattatac'
    const flames = new Image()
    flames.src = fireArt
    flames.alt = 'Pyroli lance des flammes sur Rattatac'
    flames.hidden = true
    const victory = new Image()
    victory.src = victoryArt
    victory.alt = 'Pyroli a gagné. Rattatac a quitté le terrain.'
    victory.hidden = true
    const leaveBattle = battleButton('Continuer après la victoire', () => view.close())
    leaveBattle.className = 'hunt-battle-victory'
    leaveBattle.hidden = true
    screen.append(opening, flames, victory, leaveBattle)
    body.append(screen)
    const menu = document.createElement('div')
    menu.className = 'hunt-battle-menu'
    menu.hidden = true
    const menuArt = new Image()
    menuArt.src = movesArt
    menuArt.alt = ''
    menu.append(menuArt)
    screen.append(menu)

    function showThought() {
      status.replaceChildren(createDialogue(
        'Ariel',
        'Je devrais utiliser directement la meilleure attaque pour aller plus vite.',
        getArielPortrait(),
      ))
    }

    const fire = battleButton('Lance-Flammes', async () => {
      menu.inert = true
      await complete('laura', undefined, async () => {
        if (!view.open) return
        menu.hidden = true
        flames.hidden = false
        status.textContent = 'Pyroli utilise Lance-Flammes !'
        await new Promise(resolve => window.setTimeout(resolve, 1650))
        if (!view.open) return
        flames.hidden = true
        victory.hidden = false
        leaveBattle.hidden = false
        status.textContent = 'Rattatac est K.-O. ! Touche l’image pour continuer.'
        leaveBattle.focus()
        await new Promise<void>(resolve => {
          view.addEventListener('close', () => resolve(), { once: true })
        })
      })
      menu.inert = false
      if (!menu.hidden && view.open) fire.focus()
    })
    menu.append(
      fire,
      battleButton('Morsure', showThought),
      battleButton('Vive-Attaque', showThought),
      battleButton('Flammèche', showThought),
    )

    const attack = battleButton('Attaque', () => {
      attack.remove()
      opening.hidden = true
      menu.hidden = false
      fire.focus()
    })
    attack.className = 'hunt-battle-attack'
    screen.append(attack)
  }

  function battleButton(label: string, action: () => void) {
    const control = button('', action)
    control.setAttribute('aria-label', label)
    return control
  }

  function showPong() {
    title.textContent = 'Beer pong avec Salva'
    body.append(paragraph('Touche trois gobelets. Glisse depuis la balle vers un gobelet et relâche pour lancer.'))
    const board = document.createElement('div')
    board.className = 'pong-board'
    board.setAttribute('aria-hidden', 'true')
    const targets = [{ x: .30, y: .39 }, { x: .50, y: .22 }, { x: .70, y: .39 }]
    const origin = { x: .5, y: .84 }
    const cups = targets.map((target, index) => {
      const cup = document.createElement('span')
      cup.className = 'pong-cup'
      cup.style.left = `${target.x * 100}%`
      cup.style.top = `${target.y * 100}%`
      cup.textContent = String(index + 1)
      board.append(cup)
      return cup
    })
    const ball = document.createElement('span')
    ball.className = 'pong-ball'
    board.append(ball)
    body.append(board)

    const aim = document.createElement('select')
    aim.setAttribute('aria-label', 'Gobelet à viser')
    targets.forEach((_, index) => aim.add(new Option(`Gobelet ${index + 1}`, String(index))))
    const power = document.createElement('input')
    power.type = 'range'
    power.min = '0'
    power.max = '100'
    power.value = '50'
    power.setAttribute('aria-label', 'Force du lancer')
    const aimHelp = paragraph('Vise un gobelet. Dose au milieu pour ceux de devant et un peu plus fort pour celui du fond.')
    const settings = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = 'Viser avec les commandes'
    settings.append(summary, aimHelp, aim, power, button('Lancer', () => {
      const target = targets[Number(aim.value)]
      if (!target) return
      const scale = Number(power.value) / (target.y < .3 ? 70 : 50)
      void throwBall(origin.x + (target.x - origin.x) * scale, origin.y + (target.y - origin.y) * scale)
    }))
    body.append(settings)

    function markCups() {
      const hits = getProgress().pongCups ?? []
      cups.forEach((cup, index) => {
        cup.classList.toggle('pong-cup--hit', hits.includes(index))
        aim.options[index].disabled = hits.includes(index)
      })
      aim.value = aim.options[aim.selectedIndex]?.disabled || aim.selectedIndex < 0
        ? String(targets.findIndex((_, index) => !hits.includes(index))) : aim.value
      status.textContent = `${hits.length} gobelet${hits.length === 1 ? '' : 's'} sur 3`
    }
    markCups()

    let shotPending = false
    async function throwBall(x: number, y: number) {
      if (shotPending) return
      const hit = targets.findIndex(target => Math.hypot(target.x - x, target.y - y) < .11)
      ball.animate([
        { left: '50%', top: '84%' },
        { left: `${Math.max(4, Math.min(96, x * 100))}%`, top: `${Math.max(5, Math.min(95, y * 100))}%` },
        { left: '50%', top: '84%' },
      ], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 350 })
      const hits = getProgress().pongCups ?? []
      if (hit < 0 || hits.includes(hit)) {
        if (hit >= 0) status.textContent = 'Déjà touché ! Vise un gobelet encore rouge.'
        else {
          const remaining = targets.filter((_, index) => !hits.includes(index))
          const nearest = remaining.reduce((a, b) => Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b)
          status.textContent = Math.abs(x - nearest.x) > Math.abs(y - nearest.y)
            ? (x < nearest.x ? 'Un peu plus à droite !' : 'Un peu plus à gauche !')
            : (y > nearest.y ? 'Trop court ! Mets un peu plus de force.' : 'Trop loin ! Un peu moins fort.')
        }
        return
      }
      shotPending = true
      const pongCups = [...hits, hit]
      if (pongCups.length === targets.length) await complete('salva', { pongCups })
      else if (await save({ pongCups })) markCups()
      else status.textContent = 'La progression n’a pas été enregistrée. Réessaie.'
      shotPending = false
    }

    let pointer: number | undefined
    board.addEventListener('pointerdown', event => {
      const bounds = board.getBoundingClientRect()
      if (Math.hypot((event.clientX - bounds.left) / bounds.width - origin.x, (event.clientY - bounds.top) / bounds.height - origin.y) > .15) return
      pointer = event.pointerId
      board.setPointerCapture(pointer)
    })
    board.addEventListener('pointercancel', () => { pointer = undefined })
    board.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer) return
      pointer = undefined
      const bounds = board.getBoundingClientRect()
      const x = (event.clientX - bounds.left) / bounds.width
      const y = (event.clientY - bounds.top) / bounds.height
      void throwBall(origin.x + (x - origin.x) * 1.15, origin.y + (y - origin.y) * 1.15)
    })
  }

  function showVoice() {
    title.textContent = 'Au micro avec Amin'
    body.append(paragraph('Amin veut entendre ton nouveau rap avant de te dire ce qu’il sait.'))
    const meter = document.createElement('progress')
    meter.max = voiceGoal
    meter.value = 0
    meter.setAttribute('aria-label', 'Secondes de voix cumulées')
    body.append(meter)
    const fallback = document.createElement('form')
    fallback.hidden = true
    const verse = document.createElement('textarea')
    verse.setAttribute('aria-label', 'Tes paroles')
    verse.maxLength = 2000
    verse.rows = 3
    const send = button('Valider mes paroles', () => {})
    send.type = 'submit'
    fallback.append(paragraph('Écris ou dicte 15 mots, dont au moins 10 différents.'), verse, send)
    fallback.addEventListener('submit', event => {
      event.preventDefault()
      if (acceptsVerse(verse.value)) void complete('amin')
      else status.textContent = 'Il faut au moins 15 mots, dont 10 différents.'
    })
    body.append(fallback)
    function showText() {
      cancelAudio()
      fallback.hidden = false
      mic.disabled = false
      verse.focus()
    }
    const mic = button('Allumer le micro', async () => {
      const request = ++audioRequest
      mic.disabled = true
      meter.value = 0
      status.textContent = `Autorise le micro, puis parle pendant ${voiceGoal} secondes au total. Tu peux faire des pauses.`
      try {
        const stop = await listenForVoice(seconds => {
          if (request !== audioRequest) return
          meter.value = seconds
          if (seconds >= 1) status.textContent = 'Continue !'
        }, success => {
          if (request !== audioRequest) return
          mic.disabled = false
          if (success) {
            status.textContent = 'Pas mal !'
            void complete('amin')
          } else {
            showText()
            status.textContent = 'Le micro n’a pas capté assez de voix. Tu peux réessayer ou écrire tes paroles.'
          }
        })
        if (request === audioRequest && view.open) stopAudio = stop
        else stop()
      } catch {
        if (request !== audioRequest) return
        showText()
        status.textContent = 'Le micro est indisponible. Tu peux écrire ou dicter tes paroles au clavier.'
      }
    })
    controls.append(mic, button('Écrire ou dicter mes paroles', () => {
      status.textContent = ''
      showText()
    }))
  }

  return {
    view,
    open(character: SceneConversationId) {
      if (view.open || pending) return
      challenge++
      body.replaceChildren()
      controls.replaceChildren()
      status.textContent = ''
      switch (character) {
        case 'amaury': case 'aurel': case 'adri': showRiddle(character); break
        case 'barPlayer': showRecaman(); break
        case 'erwan': showSalad(); break
        case 'laura': showBattle(); break
        case 'salva': showPong(); break
        case 'amin': showVoice(); break
      }
      view.showModal()
    },
  }
}

function button(label: string, action: () => void) {
  const control = document.createElement('button')
  control.type = 'button'
  control.textContent = label
  control.addEventListener('click', action)
  return control
}

function paragraph(text: string) {
  const node = document.createElement('p')
  node.textContent = text
  return node
}
