export const afterDormViews = ['corridor', 'hallway', 'kitchen', 'campusBar', 'recordingStudio', 'undergroundTunnels', 'reveal'] as const
export type AfterDormView = typeof afterDormViews[number]

export const corridorDialogue = [
  { id: 'signal', speaker: 'Elie', line: 'Ariel ? J’ai entendu ton signal. Onze coups !' },
  { id: 'locked-in', speaker: 'Ariel', line: 'J’étais enfermé et mon téléphone a disparu !' },
  { id: 'reaction', speaker: 'Elie', line: 'C’est trop bizarre, quelqu’un a peut-être vu qui a fait ça.' },
  { id: 'door', speaker: 'Ariel', line: 'Merci, mec ! Tu me sauves la vie.' },
  { id: 'investigate', speaker: 'Elie', line: 'J’ai entendu rire devant ta porte. Va voir au hall, tout le monde y traîne.' },
] as const

export type CorridorBeat = typeof corridorDialogue[number]['id']
type SceneLine = { id: string; speaker: 'ariel' | 'npc'; line: string }

const tunnelAfterCake = [
  { id: 'accepted', speaker: 'npc', line: 'Oh, du gâteau au chocolat ? Bon, vas-y. Je te laisse tranquille.' },
  { id: 'press-on', speaker: 'ariel', line: 'Allez, j’avance. La personne en capuche doit pas être loin.' },
  { id: 'ambush', speaker: 'ariel', line: 'Quoi ?! Qui me plaque une serviette sur la bouche ?' },
  { id: 'struggle', speaker: 'ariel', line: 'Lâche-moi ! J’essaie de lui repousser le bras… mais j’ai les jambes qui lâchent.' },
  { id: 'recognition', speaker: 'ariel', line: 'MÉRIADEC ?! Mais pourquoi ??' },
  { id: 'unconscious', speaker: 'ariel', line: '' },
] as const

export const tunnelDialogue = [
  { id: 'alone', speaker: 'ariel', line: 'Comment je vais retrouver cette personne dans ce labyrinthe ?' },
  { id: 'warning', speaker: 'npc', line: 'Mec, t’es pas censé être là. Si quelqu’un d’autre te chope, tu vas avoir des soucis.' },
  { id: 'urgent', speaker: 'ariel', line: 'Je cherche quelqu’un en capuche. C’est urgent, je dois retrouver cette personne.' },
  { id: 'refusal', speaker: 'npc', line: 'Même si c’est urgent, je peux pas te laisser passer. Fais demi-tour.' },
  { id: 'bribe', speaker: 'ariel', line: 'Il faut que je trouve un moyen de le convaincre de me laisser passer… quitte à le soudoyer.' },
  ...tunnelAfterCake,
] as const

export type TunnelBeat = typeof tunnelDialogue[number]['id']

export function gaveCakeToFlo(beat: TunnelBeat | undefined) {
  return tunnelAfterCake.some(line => line.id === beat)
}

export const hallRecap = [
  'Ça sent le poulet grillé depuis ce matin. Quelqu’un de petite taille est monté en vitesse.',
  'Cette personne s’était arrêtée devant les boîtes aux lettres.',
] as const

export const hallLetterLines = ['T’as bien', 'perdu ton', 'temps'] as const
export const hallLetterAnswer = hallLetterLines.join(' ')

export const sceneConversations = {
  amaury: [
    { id: 'chicken', speaker: 'npc', line: 'Bien joué ! Ça sent le poulet grillé depuis ce matin.' },
    { id: 'reply', speaker: 'ariel', line: 'Du poulet grillé à cette heure-ci ? J’ai même pas pris mon café.' },
  ],
  aurel: [
    { id: 'console', speaker: 'npc', line: 'J’ai vu une personne de petite taille monter les escaliers à toute vitesse.' },
    { id: 'reply', speaker: 'ariel', line: 'De petite taille ? Ça me dit quelque chose…' },
  ],
  adri: [
    { id: 'hood', speaker: 'npc', line: 'J’ai vu une personne de petite taille s’arrêter devant les boîtes aux lettres, juste avant de monter.' },
    { id: 'reply', speaker: 'ariel', line: 'Devant les boîtes aux lettres ? Qu’est-ce qu’elle y faisait ?' },
  ],
  erwan: [
    { id: 'cake', speaker: 'npc', line: 'Voilà ! Prends aussi une part de gâteau.' },
    { id: 'headphones', speaker: 'npc', line: 'J’ai vu une personne en capuche, avec des écouteurs.' },
    { id: 'music', speaker: 'npc', line: 'On aurait dit qu’elle écoutait de la musique.' },
    { id: 'reply', speaker: 'ariel', line: 'Et si on m’avait volé ma musique plutôt que ma thèse ?' },
  ],
  laura: [
    { id: 'won', speaker: 'npc', line: 'J’ai vu une personne en capuche.' },
    { id: 'reply', speaker: 'npc', line: 'Elle courait vers le bar.' },
  ],
  salva: [
    { id: 'studio', speaker: 'npc', line: 'Pas mal ! La capuche a filé vers le studio radio.' },
  ],
  barPlayer: [
    { id: 'glasses', speaker: 'ariel', line: 'Ça m’aide pas pour l’instant… mais pour taper du pied, elles sont parfaites !' },
  ],
  amin: [
    { id: 'tunnels', speaker: 'npc', line: 'Pas mal ! Tiens. Elle l’a laissé tomber en partant.' },
    { id: 'route', speaker: 'ariel', line: 'Une vieille clé rouillée… « Accès technique ». Ça doit ouvrir la porte des souterrains. J’y vais.' },
  ],
} satisfies Record<string, readonly SceneLine[]>

export type SceneConversationId = keyof typeof sceneConversations

const challengeIntros: Partial<Record<SceneConversationId, readonly SceneLine[]>> = {
  amaury: [
    { id: 'ask', speaker: 'ariel', line: 'Amaury, t’as vu quelqu’un passer devant ma chambre ce matin ?' },
    { id: 'distracted', speaker: 'npc', line: 'Des villes sans maisons… Attends, je crois que je tiens un truc.' },
    { id: 'insist', speaker: 'ariel', line: 'Amaury, j’ai pas le temps, s’il te plaît. Dis-moi juste si t’as vu quelqu’un.' },
    { id: 'still-thinking', speaker: 'npc', line: 'Des forêts sans arbres… Non, ça colle toujours pas.' },
    { id: 'offer', speaker: 'ariel', line: 'Il m’écoute même pas. Bon, si je veux savoir, va falloir que je l’aide. Fais voir.' },
  ],
  aurel: [
    { id: 'ask', speaker: 'ariel', line: 'Aurel, t’as croisé quelqu’un dans le couloir ce matin ?' },
    { id: 'distracted', speaker: 'npc', line: 'Hein ? Deux secondes… Comment ça peut grandir si on en enlève ?' },
    { id: 'insist', speaker: 'ariel', line: 'Aurel, c’est urgent. Juste un nom, s’il te plaît, et je te laisse réfléchir.' },
    { id: 'still-thinking', speaker: 'npc', line: 'Si j’en enlève encore… Non, attends, je repars du début.' },
    { id: 'offer', speaker: 'ariel', line: 'Je vais rien en tirer tant qu’il bloque là-dessus. Allez, montre-moi.' },
  ],
  adri: [
    { id: 'ask', speaker: 'ariel', line: 'Adri, t’as remarqué quelqu’un près de ma porte ? Mon téléphone a disparu.' },
    { id: 'distracted', speaker: 'npc', line: 'Des touches, mais pas de serrure… J’étais sûr d’avoir trouvé.' },
    { id: 'insist', speaker: 'ariel', line: 'Adri, écoute-moi deux secondes. Mon téléphone a disparu. T’as vu quelqu’un, oui ou non ?' },
    { id: 'still-thinking', speaker: 'npc', line: 'Et on peut entrer, mais pas sortir… C’est ça qui me bloque.' },
    { id: 'offer', speaker: 'ariel', line: 'Bon, j’ai pas le choix. On règle ton énigme, et après tu me dis ce que t’as vu.' },
  ],
  erwan: [
    { id: 'ask', speaker: 'ariel', line: 'Je sais que t’es là depuis ce matin. T’as dû voir quelqu’un passer !' },
    { id: 'maybe', speaker: 'npc', line: 'Peut-être…' },
    { id: 'insist', speaker: 'ariel', line: 'Allez, Erwan, dis-moi ce que tu sais !' },
    { id: 'deal', speaker: 'npc', line: 'Je te dis ce que j’ai vu si tu manges la salade que je viens de te préparer.' },
    { id: 'protest', speaker: 'ariel', line: 'Mais j’hallucine ! Faut vraiment que je mange ça pour que tu me répondes ?' },
    { id: 'health', speaker: 'npc', line: 'Allez, mange. C’est bon pour ta santé !' },
  ],
  laura: [
    { id: 'ask', speaker: 'ariel', line: 'Laura, tu sais où est mon téléphone ?' },
    { id: 'distracted', speaker: 'npc', line: 'Attends… Ça fait trois jours que je bloque sur ce combat.' },
    { id: 'confused', speaker: 'npc', line: 'Je comprends rien à ce que je dois faire, et Rattatac arrête pas de m’attaquer !' },
    { id: 'offer', speaker: 'ariel', line: 'Fais voir. Si je te débloque, tu me dis ce que tu sais ?' },
    { id: 'console', speaker: 'npc', line: 'Marché conclu. Tiens, je te passe la console.' },
  ],
  salva: [
    { id: 'ask', speaker: 'ariel', line: 'Salva, t’as vu passer quelqu’un en capuche ?' },
    { id: 'distracted', speaker: 'npc', line: 'J’m’en bats les couilles, mec, je joue au beer pong, là.' },
    { id: 'insist', speaker: 'ariel', line: 'Deux secondes, mec. Mon téléphone a disparu.' },
    { id: 'deal', speaker: 'npc', line: 'Bon, rentre une balle dans chacun de ces trois gobelets et je te dis ce que j’ai vu.' },
  ],
  barPlayer: [
    { id: 'ask', speaker: 'ariel', line: 'Colin, t’as vu passer quelqu’un en capuche ?' },
    { id: 'useful', speaker: 'npc', line: 'Non, j’ai rien vu. Mais j’ai un truc qui pourrait t’être utile.' },
    { id: 'lead', speaker: 'ariel', line: 'Ah, peut-être que ça va m’aider à retrouver la personne en capuche !' },
    { id: 'offer', speaker: 'npc', line: 'Résous mon énigme et je te le donne.' },
  ],
  amin: [
    { id: 'ask', speaker: 'ariel', line: 'Salva a vu quelqu’un en capuche filer par ici. T’as vu où cette personne est passée ?' },
    { id: 'remember', speaker: 'npc', line: 'Ah, ça me dit un truc… Quelqu’un en capuche a déposé un truc ici. Je sais plus où.' },
    { id: 'deal', speaker: 'npc', line: 'Au fait, t’as deux minutes ? Ça fait mille ans que tu me promets un freestyle.' },
    { id: 'insist', speaker: 'ariel', line: 'Amin, j’ai pas le temps, là. T’es sûr que tu sais plus où la personne a posé le truc ?' },
    { id: 'ready', speaker: 'npc', line: 'Vas-y, lâche ton freestyle. Pendant ce temps, je retrouve le truc.' },
  ],
}

export function sceneConversation(character: SceneConversationId, solved: boolean): readonly SceneLine[] | undefined {
  return solved ? sceneConversations[character] : challengeIntros[character]
}

export function isSceneConversationId(value: unknown): value is SceneConversationId {
  return typeof value === 'string' && Object.hasOwn(sceneConversations, value)
}

export const sceneConversationIds = {
  corridor: [],
  hallway: ['amaury', 'aurel', 'adri'],
  kitchen: ['erwan', 'laura'],
  campusBar: ['salva', 'barPlayer'],
  recordingStudio: ['amin'],
  undergroundTunnels: [],
  reveal: [],
} satisfies Record<AfterDormView, readonly SceneConversationId[]>

export const riddles = {
  amaury: {
    name: 'Amaury', question: 'J’ai des villes sans maisons, des forêts sans arbres, de l’eau sans poissons.',
    answers: ['carte', 'carte routière', 'carte géographique', 'plan', 'planisphère'], options: ['Un aquarium', 'Une carte', 'Un jeu vidéo'],
    wrong: 'Et les poissons, ils seraient où ? Il faut que les trois détails collent.',
    hints: ['Pense à ce que tu consultes avant un voyage.', 'On la plie, ou on l’ouvre sur un écran.'],
  },
  aurel: {
    name: 'Aurel', question: 'Plus on m’enlève de choses, plus je deviens grand.',
    answers: ['trou', 'fosse', 'cratère'], options: ['Un trou', 'Un gâteau', 'Un arbre'],
    wrong: 'Essaie de te représenter ce qui grandit quand tu retires une pelletée.',
    hints: ['Pense à un jardin ou à une route.', 'Plus on creuse, plus il s’élargit.'],
  },
  adri: {
    name: 'Adri', question: 'J’ai des touches mais aucune serrure, un espace mais aucune pièce, et on peut entrer mais jamais sortir.',
    answers: ['clavier', 'clavier d’ordinateur', 'clavier informatique'], options: ['Un piano', 'Une porte', 'Un clavier'],
    wrong: 'Ça colle avec les touches. Mais avec « espace » et « entrer » aussi ?',
    hints: ['Tu en as un devant toi chaque fois que tu écris un message.', 'Entrée, Espace, Retour…'],
  },
} as const

export const recamanPuzzle = {
  terms: [0, 1, 3, 6, 2, 7, 13, 20, 12, 21, 11],
  answer: [22, 10],
  hints: [
    'Regarde de combien on bouge entre deux nombres, qu’on avance ou qu’on recule.',
    'Les sauts font 1, puis 2, puis 3, puis 4 cases… À chaque saut, essaie d’abord de reculer.',
    'Si reculer te fait passer sous zéro ou retomber sur un nombre déjà écrit, avance du même nombre de cases. Depuis 11, le prochain saut fait 11 cases.',
  ],
} as const

export const partyLines = [
  { speaker: 'Tous', line: 'SURPRISE !' },
  { speaker: 'Elie', line: 'Alors, bien enfermé ce matin ?' },
  { speaker: 'Laura', line: 'On voulait fêter ta thèse avec une vraie chasse au trésor.' },
  { speaker: 'Erwan', line: 'On ne fête pas un docteur le ventre vide.' },
  { speaker: 'Salva', line: 'Et sans un beer pong ? Impossible.' },
  { speaker: 'Amin', line: 'Ton rap était pas mal du tout, Docteur.' },
  { speaker: 'Mériadec', line: 'T’as vu ta tête dans les tunnels ? J’ai failli tout gâcher en rigolant.' },
  { speaker: 'Colin', line: 'Les lunettes, c’était pour passer incognito. Bon, avec la banderole, c’est raté !' },
  { speaker: 'Violaine', line: 'T’as tout plein de vrais cadeaux en plus de cette aventure !' },
  { speaker: 'Ariel', line: 'Attends… c’est toi, la personne en capuche ?' },
  { speaker: 'Rebecca', line: 'J’espère que ça t’a plu !' },
  { speaker: 'Rebecca', line: 'Les énigmes étaient un peu simples…' },
  { speaker: 'Rebecca', line: 'J’avais pas envie que tu t’empêches de taper du pied…' },
  { speaker: 'Rebecca', line: '… pour chercher un code à la place :p' },
  { speaker: 'Rebecca', line: 'Voilà ton téléphone et la clé USB avec tes nouveaux sons !', returnsItems: true },
  { speaker: 'Ariel', line: 'Merci, vraiment. Vous n’allez pas me laisser oublier cette journée.' },
] satisfies readonly { speaker: string; line: string; returnsItems?: boolean }[]

export const saladBitesRequired = 4
