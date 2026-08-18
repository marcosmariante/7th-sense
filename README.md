# 7th Sense

Visualizador e escutador de conceitos de composição musical. Cada conceito tem três camadas:
texto curto, forma geométrica interativa e som.


## Arrancar

```bash
npm install
npm run dev      # http://localhost:5173
```

Para gerar o ficheiro único distribuível:

```bash
npm run build    # dist/7th-sense.html
```

O ficheiro em `dist/` é autocontido — abre por duplo clique, sem servidor e sem ligação à rede.

## Módulos

| # | Módulo | Forma |
|---|--------|-------|
| 0 | O mapa | — |
| 1 | Frequência e intervalo | Lissajous, série harmónica |
| 2 | Roda cromática e modos | polígono no círculo de 12 |
| 3 | Acordes | polígono inscrito |
| 4 | Condução de vozes (Tonnetz) | retículo triangular |
| 5 | Fita de vozes | fitas paralelas, voicing conduzido vs posição fundamental |
| 6 | Métrica e subdivisão | roda rítmica |
| 7 | Harmonógrafo | pêndulos acoplados |
| 8 | Harmonia funcional | ciclo de quintas |
| 9 | Melodia sobre harmonia | piano roll colorido por função |
| 10 | Caminhos melódicos | curvas altura×tempo, nove rotas até ao alvo |
| 11 | Gravidade tonal | relevo de potencial |
| 12 | Hélice de alturas | hélice, uma volta por oitava |
| 13 | Motivo e forma | contorno |
| 14 | Treino de ouvido | — |

## Testes

```bash
npm test         # teoria musical, em Node
npm run test:e2e # percorre todos os módulos num browser e falha com qualquer erro de JS
                 # (uma vez, antes da primeira execução: npx playwright install chromium)
```

Regra do projeto: qualquer afirmação teórica que o app faça no ecrã tem de ter um teste em
`test/theory.test.mjs`.

## Estado

v1 completa, Fase A (novo motor de áudio, gravidade tonal, harmonógrafo) e Fase B
(caminhos melódicos, hélice de alturas, fita de condução de vozes) implementadas. Plano completo em [`docs/PLANO-V2.md`](docs/PLANO-V2.md); convenções de
desenvolvimento em [`CLAUDE.md`](CLAUDE.md).
