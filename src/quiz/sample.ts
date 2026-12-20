import { newId } from './factory'
import type { Quiz } from './types'

/** Quiz pronto para experimentar o jogo sem precisar montar um do zero. */
export function createSampleQuiz(): Quiz {
  const now = Date.now()
  return {
    id: newId(),
    title: 'Quiz de exemplo',
    description: 'Cinco perguntas de conhecimentos gerais para testar uma partida.',
    createdAt: now,
    updatedAt: now,
    questions: [
      { id: newId(), kind: 'multiple', text: 'Qual é o maior planeta do Sistema Solar?', points: 1, options: ['Terra', 'Júpiter', 'Saturno', 'Netuno'], correctIndex: 1 },
      { id: newId(), kind: 'open', text: 'Qual é a capital da Austrália?', points: 2, answer: 'Camberra' },
      { id: newId(), kind: 'multiple', text: 'Quantos lados tem um hexágono?', points: 1, options: ['5', '6', '7', '8'], correctIndex: 1 },
      { id: newId(), kind: 'multiple', text: 'Qual elemento químico tem o símbolo "O"?', points: 1, options: ['Ouro', 'Ósmio', 'Oxigênio'], correctIndex: 2 },
      { id: newId(), kind: 'open', text: 'Em que ano o ser humano pisou na Lua pela primeira vez?', points: 2, answer: '1969' },
    ],
  }
}
