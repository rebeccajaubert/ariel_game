import { dormSignal } from '../content/dorm-room'
import { differences, requiredDifferences } from '../content/seven-differences'
import type { DormProgress } from '../save/dorm-room'

interface HintTopic {
  label: string
  clues: string[]
}

export function dormHintTopics(progress: DormProgress): HintTopic[] {
  if (progress.view === 'undergroundTunnels') {
    if (progress.tunnelBeat === 'bribe') {
      return [{ label: 'Convaincre Flo', clues: [
        'Flo veut te faire faire demi-tour. Qu’est-ce qui pourrait le faire changer d’avis ?',
        'Pense à ce qu’Erwan t’a donné à la cuisine.',
        'Ouvre l’inventaire, sélectionne la part de gâteau et choisis « Donner le gâteau à Flo ».',
      ] }]
    }
    return [{ label: 'Poursuivre dans les tunnels', clues: [
      progress.tunnelBeat === 'unconscious'
        ? 'Touche « Reprendre connaissance » pour continuer.'
        : 'Touche la bulle d’Ariel ou de Flo pour faire avancer la scène.',
    ] }]
  }

  const topics: HintTopic[] = []
  if (progress.view === 'sevenDifferences') {
    const found = progress.differencesFound ?? []
    const remaining = differences.findIndex((_, index) => !found.includes(index))
    if (found.length < requiredDifferences && remaining >= 0) {
      const [[x, y]] = differences[remaining]
      const column = x < 40 ? 'à gauche' : x > 65 ? 'à droite' : 'au centre'
      const row = y < 25 ? 'vers le haut' : y < 50 ? 'au milieu' : 'vers le bas'
      topics.push({ label: 'Les sept différences', clues: [
        'Fixe un détail sur un dessin, puis retrouve-le au même endroit sur l’autre.',
        `Regarde plutôt ${column}.`,
        `Sur le dessin du haut, compare la zone ${column}, ${row}.`,
      ] })
    }
  }

  if (progress.boxUnlocked) {
    topics.push({ label: 'Le signal d’urgence', clues: [
      'Le mot dans la boîte est destiné à quelqu’un qui peut t’entendre.',
      'Souviens-toi du tuyau qui transmettait le signal.',
      dormSignal.hint,
    ] })
    return topics
  }

  const hasBox = progress.inventory.includes('lockbox')
  const hasBall = progress.inventory.includes('ball')
  if (!hasBox) {
    topics.push({ label: 'Retrouver le code d’urgence', clues: [
      'Où rangerais-tu quelque chose que tu ne veux pas perdre ?',
      'Le bureau a de quoi cacher plus que des feuilles.',
      'Ouvre le tiroir du haut du bureau et examine la boîte.',
    ] })
  }
  if (hasBox && !progress.notebookSeen) {
    topics.push({ label: 'Le premier symbole', clues: [
      'Ce signe rappelle quelque chose vu en cours.',
      'Ses anciennes notes de maths pourraient te rendre service.',
      'Lis la dernière page du carnet dans le tiroir du milieu.',
    ] })
  }
  if (!progress.ballInflated && (hasBox || hasBall)) {
    topics.push(hasBall
      ? { label: 'Le ballon', clues: [
        'Tout se joue peut-être dans ce qui lui manque.',
        'Essaie de lui redonner son volume.',
        'Choisis « Essayer de le regonfler », puis souffle dedans. Si le micro est indisponible, gonfle-le à la main.',
      ] }
      : { label: 'Le deuxième symbole', clues: [
        'Ce cercle ressemble à quelque chose qu’on peut faire rouler.',
        'Un ballon peut passer inaperçu quand il est à plat.',
        'Soulève le matelas pour chercher le ballon sous le lit.',
      ] })
  }
  if (hasBox && !progress.heartSeen) {
    topics.push({ label: 'Le troisième symbole', clues: [
      'Ce cœur te rappelle peut-être quelqu’un.',
      'Cherche le cadre avec un cœur parmi les photos près du bureau.',
      'Retourne la photo dans le cadre en forme de cœur.',
    ] })
  }
  if (hasBox && progress.notebookSeen && progress.ballInflated && progress.heartSeen) {
    topics.push({ label: 'La combinaison', clues: [
      'Le couvercle t’indique comment mettre tes découvertes dans l’ordre.',
      'Commence par le résultat du carnet, puis utilise les chiffres du ballon et de la photo.',
      progress.view === 'boxCode'
        ? 'Une primitive de 2x + 1 est x² + x. Entre 0 et 2, cela donne 6. Le ballon porte un 7 et la photo un 4. Essaie 674.'
        : 'Ouvre la boîte depuis la sacoche pour essayer ta combinaison.',
    ] })
  }
  return topics
}
