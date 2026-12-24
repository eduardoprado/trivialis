import { newId } from './factory'
import type { MultipleChoiceQuestion, OpenQuestion, Quiz, TimeLimit } from './types'

type Text = [original: string, translated: string]

function multiple(
  [text, translatedText]: Text,
  options: Text[],
  correctIndex: number,
  points: number,
  timeLimit: TimeLimit = 'inherit',
): MultipleChoiceQuestion {
  return {
    id: newId(),
    kind: 'multiple',
    text,
    translatedText,
    options: options.map(([option]) => option),
    // Tradução igual à original fica vazia: ela aparece uma vez só.
    translatedOptions: options.map(([option, translated]) => (translated === option ? '' : translated)),
    correctIndex,
    points,
    timeLimit,
    media: null,
  }
}

function open([text, translatedText]: Text, [answer, translatedAnswer]: Text, points: number, timeLimit: TimeLimit = 'inherit'): OpenQuestion {
  return {
    id: newId(),
    kind: 'open',
    text,
    translatedText,
    answer,
    translatedAnswer: translatedAnswer === answer ? '' : translatedAnswer,
    points,
    timeLimit,
    media: null,
  }
}

/**
 * Quiz pronto para experimentar o jogo sem precisar montar um do zero. Serve de referência:
 * bilíngue (português e inglês), mistura múltipla escolha e resposta escrita, pontuações diferentes,
 * revelação automática das alternativas e cronômetro herdado do quiz, definido na seção ou próprio da pergunta.
 */
export function createSampleQuiz(): Quiz {
  const now = Date.now()
  return {
    id: newId(),
    title: 'Quiz de exemplo',
    translatedTitle: 'Sample quiz',
    description: 'Duas rodadas, Ciência e Geografia, com 10 perguntas de múltipla escolha e de resposta escrita.',
    translatedDescription: 'Two rounds, Science and Geography, with 10 multiple-choice and written-answer questions.',
    languages: { bilingual: true, primary: 'pt', secondary: 'en' },
    timeLimit: 30,
    autoReveal: { enabled: true, questionDelay: 3, optionInterval: 1.5 },
    createdAt: now,
    updatedAt: now,
    sections: [
      {
        id: newId(),
        title: 'Ciência',
        translatedTitle: 'Science',
        description: 'Do espaço ao corpo humano: planetas, elementos químicos e grandes cientistas.',
        translatedDescription: 'From space to the human body: planets, chemical elements and great scientists.',
        timeLimit: 'inherit',
        questions: [
          multiple(
            ['Qual é o maior planeta do Sistema Solar?', 'What is the largest planet in the Solar System?'],
            [['Terra', 'Earth'], ['Júpiter', 'Jupiter'], ['Saturno', 'Saturn'], ['Netuno', 'Neptune']],
            1,
            1,
          ),
          multiple(
            ['Qual gás as plantas absorvem do ar para fazer a fotossíntese?', 'Which gas do plants take in from the air for photosynthesis?'],
            [['Oxigênio', 'Oxygen'], ['Nitrogênio', 'Nitrogen'], ['Gás carbônico', 'Carbon dioxide']],
            2,
            1,
            20,
          ),
          open(['Qual é o símbolo químico do ouro?', 'What is the chemical symbol for gold?'], ['Au', 'Au'], 2),
          multiple(
            ['Quantos ossos tem o corpo de um adulto?', 'How many bones are there in the adult human body?'],
            [['106', '106'], ['206', '206'], ['306', '306'], ['406', '406']],
            1,
            2,
          ),
          open(
            ['Qual cientista formulou a teoria da relatividade?', 'Which scientist developed the theory of relativity?'],
            ['Albert Einstein', 'Albert Einstein'],
            3,
            45,
          ),
        ],
      },
      {
        id: newId(),
        title: 'Geografia',
        translatedTitle: 'Geography',
        description: 'Uma volta ao mundo por oceanos, capitais, fronteiras e montanhas.',
        translatedDescription: 'A trip around the world through oceans, capitals, borders and mountains.',
        timeLimit: 45,
        questions: [
          multiple(
            ['Qual é o maior oceano do planeta?', 'What is the largest ocean on Earth?'],
            [['Atlântico', 'Atlantic'], ['Índico', 'Indian'], ['Pacífico', 'Pacific'], ['Ártico', 'Arctic']],
            2,
            1,
          ),
          open(['Qual é a capital da Austrália?', 'What is the capital of Australia?'], ['Camberra', 'Canberra'], 2),
          multiple(
            ['Em qual continente fica o Egito?', 'On which continent is Egypt?'],
            [['Ásia', 'Asia'], ['África', 'Africa'], ['Europa', 'Europe']],
            1,
            1,
            15,
          ),
          multiple(
            [
              'Qual destes países faz fronteira com todos os outros países da América do Sul, exceto dois?',
              'Which of these countries borders every other South American country except two?',
            ],
            [['Argentina', 'Argentina'], ['Peru', 'Peru'], ['Brasil', 'Brazil'], ['Colômbia', 'Colombia'], ['Bolívia', 'Bolivia']],
            2,
            3,
          ),
          open(['Qual é a montanha mais alta do mundo?', 'What is the highest mountain in the world?'], ['Monte Everest', 'Mount Everest'], 2),
        ],
      },
    ],
  }
}
