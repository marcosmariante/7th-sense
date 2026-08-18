# 7th Sense — instruções para o Claude Code

## O que é este projeto
Um visualizador e escutador de conceitos de composição musical. Cada conceito aparece em três
camadas obrigatórias: **texto curto → forma geométrica → som**. O resultado final é um único
ficheiro HTML autocontido (`dist/7th-sense.html`) que abre por duplo clique, sem servidor e sem
rede.

## Regras de design (não negociáveis)
1. **Toda a forma é tocável.** Se uma figura muda, tem de soar. Se soa, tem de se ver. Nunca um
   sem o outro. Um módulo novo sem áudio está incompleto.
2. **Trajetória acima de estado.** Entre desenhar um objeto e desenhar o caminho até ele, desenha-se
   o caminho. É a diferença entre um diagrama e uma ferramenta de composição.
3. **A beleza tem de ser verdadeira.** A forma bonita tem de ser a forma correta — a gravidade
   tonal desenhada como campo real, o Tonnetz como retículo real. Nada de enfeite que minta sobre
   a estrutura.
4. **Nada de melodias protegidas.** Referir peças pelo nome é seguro; reproduzir a melodia não é.
   Exemplos devem ser progressões genéricas ou domínio público.
5. **Texto neutro.** Sem referências pessoais, sem pressupor um instrumento específico
   ("no teu instrumento", não "na guitarra").

## Comandos
```bash
npm install
npm run dev        # servidor em http://localhost:5173 (módulos ES precisam de http, não file://)
npm test           # testes de teoria musical em Node, sem browser
npm run build      # gera dist/7th-sense.html autocontido
npm run test:e2e   # teste de fumo com Playwright sobre o build
npm run check      # tudo acima, em sequência
```

## Estrutura
```
src/
  core/
    audio.js     motor de áudio: Karplus-Strong, pad, ruído, reverb, glideVoice, scheduler
    theory.js    dados e funções de teoria — SEM DOM e SEM áudio (tem de correr em Node)
    viz.js       primitivas de desenho partilhadas (roda cromática, arpejo)
    dom.js       el/btn/canvas/loop/onCleanup — ciclo de vida dos módulos
  modules/       um ficheiro por módulo, numerado
  main.js        router + registo de módulos
  styles.css     folha única
```

## Como adicionar um módulo
1. Criar `src/modules/NN-nome.js` exportando por omissão
   `{ id, nav, title, sub, build(root) }`.
2. Registá-lo em `MODULES` no `src/main.js`, na posição pretendida (a numeração do menu vem da
   ordem do array — atualizar também os prefixos em `nav`).
3. Acrescentar a linha correspondente à tabela do módulo `00-mapa.js`.
4. Terminar sempre com um bloco `.train` (3 exercícios concretos, com prazos, não "quando te
   sentires pronto").
5. Se o módulo afirmar algo teórico novo, **escrever o teste correspondente** em
   `test/theory.test.mjs`. Esta regra não tem exceções: já foram detetados dois erros factuais
   desta forma.

## Ciclo de vida — o erro mais fácil de cometer
`runCleanup()` corre a cada mudança de módulo. Qualquer `setInterval`, `setTimeout`,
`requestAnimationFrame`, voz de áudio contínua ou `scheduler` criado dentro de `build()` **tem de
ser registado** com `onCleanup(fn)`. `loop()` já o faz sozinho. Esquecer isto deixa áudio a tocar
depois de sair do módulo.

## Áudio
- Chamar `note/chord/click` com tempos **absolutos** (`now() + offset`), nunca com `setTimeout`
  para disparar som — o agendamento tem de ser feito pelo relógio do AudioContext.
- Para padrões repetitivos usar `scheduler()`, que tem look-ahead e não sofre com o throttling
  de separadores em segundo plano.
- `note()` usa corda pinçada por omissão; passar `'sine'`/`'triangle'` como último argumento
  força um oscilador simples (usado para demonstrar parciais puros).
- O AudioContext só arranca depois de um clique do utilizador. Nunca tocar som ao carregar.

## Estado e próximos passos
- v1 (módulos 0–8 e 11) e Fase A (módulos 9 e 10 + motor de áudio novo) estão feitos.
- O plano completo está em `docs/PLANO-V2.md`. **Ler antes de propor trabalho novo.**
- Próximo trabalho previsto (Fase B): grafo de caminhos cromáticos, hélice de alturas, fita de
  condução de vozes. Depois Fase C (i18n, móvel, acessibilidade, permalinks) e Fase D (gerador de
  restrições, exportar MIDI, analisador de cifras).

## Limites do âmbito
Isto é um **instrumento de estudo com saída para MIDI**. Não é um LMS, não é um sequenciador, não
é uma DAW. Quando uma funcionalidade proposta só faz sentido numa dessas três coisas, é sinal de
que está fora do âmbito.

## Ponto de corte técnico
Ficheiro único até ~150 kB no `dist`. Acima disso, ou quando entrarem traduções, avaliar divisão
por rotas e carregamento diferido. WebGL só para o toro do Tonnetz — todo o resto em canvas 2D.
