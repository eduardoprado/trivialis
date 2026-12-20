import { newId } from './factory'
import type { Quiz } from './types'

/** Quiz pronto para experimentar o jogo sem precisar montar um do zero. */
export function createSampleQuiz(): Quiz {
  const now = Date.now()
  return {
    id: newId(),
    title: 'Quiz de exemplo',
    description: 'Duas rodadas de conhecimentos gerais para testar uma partida.',
    timeLimit: 30,
    autoReveal: { enabled: true, questionDelay: 3, optionInterval: 1.5 },
    createdAt: now,
    updatedAt: now,
    sections: [
      {
        id: newId(),
        title: 'Ciência',
        timeLimit: 'inherit',
        questions: [
          { id: newId(), kind: 'multiple', text: 'Qual é o maior planeta do Sistema Solar?', points: 1, timeLimit: 'inherit', options: ['Terra', 'Júpiter', 'Saturno', 'Netuno'], correctIndex: 1 },
          { id: newId(), kind: 'multiple', text: 'Qual elemento químico tem o símbolo "O"?', points: 1, timeLimit: 'inherit', options: ['Ouro', 'Ósmio', 'Oxigênio'], correctIndex: 2 },
          { id: newId(), kind: 'multiple', text: 'Quantos lados tem um hexágono?', points: 1, timeLimit: 15, options: ['5', '6', '7', '8'], correctIndex: 1 },
        ],
      },
      {
        id: newId(),
        title: 'Geografia e história',
        timeLimit: 45,
        questions: [
          { id: newId(), kind: 'open', text: 'Qual é a capital da Austrália?', points: 2, timeLimit: 'inherit', answer: 'Camberra' },
          { id: newId(), kind: 'open', text: 'Em que ano o ser humano pisou na Lua pela primeira vez?', points: 2, timeLimit: 'inherit', answer: '1969' },
        ],
      },
    ],
  }
}
