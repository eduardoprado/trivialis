# Trivialis

Site para criar e jogar quiz e trivia em grupo, no estilo trivia de bar.

A versão atual é só front-end: não há back-end nem banco de dados, e tudo roda e fica salvo localmente no navegador.

## O que já dá para fazer

- Criar, editar e excluir quizzes (título, descrição e perguntas).
- Perguntas de múltipla escolha (2 a 6 alternativas, uma correta) ou de resposta aberta.
- Pontuação por pergunta, reordenação e duplicação de perguntas.
- Seções temáticas (rodadas) dentro do quiz: criar, renomear, reordenar e mover perguntas entre elas.
- Revelação automática (opcional, por quiz): ao entrar na pergunta aparece só o enunciado, depois as alternativas uma a uma, e o cronômetro começa sozinho. Os tempos (padrão: 3 s e 1,5 s) ficam nas configurações avançadas do editor.
- Cronômetro em três níveis: padrão do quiz, da seção ou da pergunta. Cada nível pode herdar o tempo do nível de cima.
- Jogar uma partida em grupo, conduzida por quem apresenta: cadastrar os times, mostrar uma pergunta por vez, revelar a resposta, marcar quem acertou e ver o placar e o resultado final (com empates). Setas → e ← avançam e voltam; espaço inicia e pausa o cronômetro, que bipa ao terminar. O resultado mostra os pontos de cada time por seção.
- Duas telas: a de controle, de quem apresenta, e a dos jogadores, uma janela só de exibição para projetar ou compartilhar. A dos jogadores acompanha a de controle sozinha, desde que as duas estejam abertas no mesmo navegador. Quem apresenta escolhe o que ela mostra (pergunta, placar ou tema da seção) e pode ver a resposta certa antes de revelar.
- A partida em andamento fica salva: dá para recarregar a página ou sair e continuar depois.
- Tudo é salvo no `localStorage` do navegador.

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [oxlint](https://oxc.rs/docs/guide/usage/linter) para lint

## Rodando localmente

Requer Node 22 ou superior.

```bash
npm install
npm run dev
```

## Scripts

| Comando           | O que faz                                      |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Sobe o servidor de desenvolvimento             |
| `npm run build`   | Checa os tipos e gera o build em `dist/`       |
| `npm run preview` | Serve o build de `dist/` localmente            |
| `npm run lint`    | Roda o oxlint                                  |
