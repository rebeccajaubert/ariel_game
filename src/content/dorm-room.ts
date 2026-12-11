export const dormDialogue = {
  dressing: { line: 'Je devrais m’habiller. J’ai bientôt cours.' },
  heardClick: { line: 'Hein ? Qu’est-ce qui se passe avec ma porte ?', next: 'lockedIn' },
  lockedIn: { line: 'Merde, je suis enfermé.', next: 'suspectsSomeone' },
  suspectsSomeone: { line: 'Mais qui m’emmerde comme ça ? Et pourquoi ?', next: 'looksForPhone' },
  looksForPhone: { line: 'Mon téléphone… Je vais appeler quelqu’un.', next: 'missingPhone' },
  missingPhone: {
    narration: 'La fouille commence. Cinq minutes plus tard…',
    line: 'J’ai cherché partout. Trop bizarre… Où est passé mon téléphone ?',
    next: 'shoutsForHelp',
  },
  shoutsForHelp: { line: 'HÉ ! À L’AIDE ! JE SUIS ENFERMÉ !', next: 'hearsHallMusic' },
  hearsHallMusic: { line: 'Avec la musique dans le hall, personne ne m’entend.', next: 'considersWindow' },
  considersWindow: { line: 'Je saute par la fenêtre ? Non, trop compliqué.', next: 'nobodyOutside' },
  nobodyOutside: { line: 'Il n’y a personne dehors. Tout le monde est en cours. Quelle poisse !', next: 'remembersElie' },
  remembersElie: { line: 'Elie ! On avait l’habitude de s’appeler en tapant des codes sur le radiateur.', next: 'remembersPipes' },
  remembersPipes: { line: 'Le son passait par les tuyaux, d’une chambre à l’autre.', next: 'elieNearby' },
  elieNearby: { line: 'Il va rarement en cours. Il doit être dans sa chambre.', next: 'remembersCode' },
  remembersCode: { line: 'Merde, j’ai oublié notre code d’urgence.', next: 'boxedCode' },
  boxedCode: { line: 'Ah, si ! Je l’avais noté et rangé dans une boîte.', next: 'searching' },
  searching: { line: 'Je crois que la boîte est dans le tiroir de mon bureau.' },
  foundBox: { line: 'Ah, voilà la boîte !' },
} as const

export type DormStep = keyof typeof dormDialogue

export const dormTutorial = {
  dialogue: 'Touche la bulle pour passer à la réplique suivante.',
  search: 'Touche les endroits à fouiller. Certains s’ouvrent en gros plan pour te montrer des objets ou des indices.',
}

export const dormBox = {
  label: 'Boîte verrouillée',
  symbolsLabel: 'Intégrale, cercle, cœur',
  roomReminder: 'Il me faut les trois chiffres pour ouvrir la boîte.',
  dialogue: [
    'Ah, voilà la boîte ! Putain, j’ai aussi oublié le code.',
    'Je me doutais que j’allais oublier. Je me suis laissé un indice.',
    'Ces symboles gravés doivent m’aider à retrouver le code.',
  ],
}

export const dormSignal = {
  pattern: '·−· · −− ·· ···',
  boxLine: 'REGIS… Pour notre signal d’urgence, il faut onze coups.',
  radiatorLine: 'Onze coups sur le radiateur. Elie devrait reconnaître le signal.',
  hint: 'Le mot dans la boîte parle du signal d’urgence. Tape onze fois sur le radiateur.',
}

export const dormLockSound = {
  lettering: 'CLIC !',
  announcement: 'Clic. Ça vient de la porte du couloir.',
}
