# Trivialis

Ferramenta para quem apresenta um quiz presencial, no estilo trivia de bar: você monta o quiz, conduz a partida pela tela de controle e projeta as perguntas numa segunda tela. Os times respondem no papel; quem apresenta marca os acertos e o site cuida do placar.

**Site:** https://eduardoprado.github.io/trivialis/

Não há back-end nem conta de usuário: tudo roda e fica salvo no próprio navegador.

## O que dá para fazer

### Montar o quiz

- Criar, editar e excluir quizzes, com título e descrição. Com a lista vazia, dá para começar pelo quiz de exemplo (bilíngue, português e inglês).
- Dividir o quiz em **seções temáticas** (rodadas): criar, renomear, reordenar e mover perguntas entre elas. Cada seção pode ter uma descrição, que aparece na tela do tema.
- Três tipos de pergunta:
  - **Múltipla escolha**, com 2 a 6 alternativas e uma correta;
  - **Resposta aberta**;
  - **"Qual é a música?"**: um trecho de um vídeo do YouTube ou de um arquivo de áudio, marcado por início e duração (o `?t=1m30s` do link já preenche o início). A resposta mostra música, artista, álbum, ano e capa (sem capa, vale a miniatura do vídeo). O editor toca uma prévia e avisa quando o vídeo não pode tocar fora do YouTube, quando o link é de um clipe ou quando o trecho passa do fim.
  Dá para **pontuar música e artista separados**: você escolhe quanto vale acertar só a música, só o artista ou os dois.
- Pontuação por pergunta, reordenação e duplicação de perguntas.
- **Imagem ou música** opcional em qualquer pergunta (até 25 MB), com prévia, troca e remoção.
- **Cronômetro** em três níveis: padrão do quiz, da seção ou da pergunta; cada nível pode herdar o tempo do nível de cima ou ficar sem cronômetro.
- **Revelação automática** (opcional): aparece só o enunciado, depois as alternativas uma a uma, e então o cronômetro começa sozinho. Os tempos (padrão: 3 s e 1,5 s) ficam nas configurações avançadas.
- **Quiz bilíngue** (opcional): título, seções (tema e descrição), enunciados, alternativas e respostas em duas línguas, entre português, inglês, espanhol, francês, italiano e alemão. A segunda língua aparece em itálico e em outra cor; tradução vazia de alternativa ou resposta vale a original.

### Conduzir a partida

- Cadastrar os times, mostrar uma pergunta por vez, revelar a resposta, marcar quem acertou e acompanhar o placar.
- Cada seção abre com a **tela do tema**, com a descrição, se houver; a primeira pergunta só aparece quando quem apresenta avança. No quiz bilíngue com descrição, as duas línguas ficam lado a lado.
- **Duas telas**: a de controle, de quem apresenta, e a dos jogadores, uma janela só de exibição para projetar ou compartilhar. A dos jogadores acompanha a de controle sozinha, desde que as duas estejam abertas **no mesmo navegador e no mesmo computador**. Quem apresenta escolhe o que ela mostra (pergunta, placar ou tema da seção), vê a resposta certa antes de revelar e já enxerga a próxima pergunta.
- Imagens aparecem grandes na tela dos jogadores; músicas tocam na tela de controle, enquanto os jogadores veem o aviso "Ouçam!" com o progresso do trecho.
- Atalhos: **→** e **←** avançam e voltam; **espaço** inicia e pausa o cronômetro, que bipa ao terminar.
- A partida em andamento fica salva: dá para recarregar a página ou sair e continuar depois.

### Final da partida

- **Pódio** revelado passo a passo na tela dos jogadores (3º, 2º e campeão, com confete), depois a classificação completa, com empates.
- **Estatísticas**: posição de cada time depois de cada pergunta, pontos por seção, pergunta mais difícil e mais fácil e maior sequência de acertos.
- Quem apresenta controla cada passo pela tela de controle ou pelas setas.

## Onde os dados ficam

- Quizzes e partidas ficam no `localStorage` do navegador.
- Imagens e áudios ficam no IndexedDB, porque não cabem no `localStorage`. Arquivos que nenhum quiz nem partida usa são apagados depois de um dia.
- Os dados ficam só naquele navegador, naquele computador: limpar os dados do site apaga tudo, e outro navegador não vê os seus quizzes.
- Perguntas com YouTube precisam de internet na hora da partida; arquivos de áudio enviados, não.

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [oxlint](https://oxc.rs/docs/guide/usage/linter) para lint
- Rotas por hash (`#/quizzes/…`), sem servidor: o build é estático e funciona em qualquer pasta (`base: './'`).

## Rodando localmente

Requer Node 22 ou superior.

```bash
npm install
npm run dev
```

O site abre em http://localhost:5173. Em desenvolvimento existe também `#/dev/podio`, um laboratório do final da partida com partidas de mentira; ele não entra no build.

## Scripts

| Comando           | O que faz                                |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Sobe o servidor de desenvolvimento       |
| `npm run build`   | Checa os tipos e gera o build em `dist/` |
| `npm run preview` | Serve o build de `dist/` localmente      |
| `npm run lint`    | Roda o oxlint                            |

## Publicação no GitHub Pages

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) roda o lint, gera o build e publica a pasta `dist/` no GitHub Pages a cada push na `main`. Também dá para rodar manualmente pela aba **Actions**.

Configuração, uma vez só: no GitHub, em **Settings → Pages → Build and deployment**, escolha **Source: GitHub Actions**. Depois do primeiro deploy, o site fica em https://eduardoprado.github.io/trivialis/.

## Estrutura do código

```
src/
  quiz/        modelo do quiz: tipos, criação, validação, línguas, mídia, YouTube, armazenamento
  game/        modelo da partida: placar, sequência de perguntas, cronômetro, pódio, estatísticas
  pages/       editor do quiz e lista de quizzes
  pages/play/  tela de controle da partida
  pages/screen/ tela dos jogadores, pódio e estatísticas finais
  ui/          componentes e utilitários compartilhados (confirmação, player de música, bipe)
  router.ts    rotas por hash
```
