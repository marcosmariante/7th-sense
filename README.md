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
| 1 | Frequência e intervalo | figura de Lissajous, série harmónica |
| 2 | Roda cromática e modos | polígono no círculo de 12 |
| 3 | Acordes | polígono inscrito |
| 4 | Condução de vozes (Tonnetz) | retículo triangular |
| 5 | Métrica e subdivisão | roda rítmica |
| 6 | Harmonia funcional | ciclo de quintas |
| 7 | Melodia sobre harmonia | piano roll colorido por função |
| 8 | Motivo e forma | contorno |
| 9 | Gravidade tonal | relevo de potencial |
| 10 | Harmonógrafo | curva de pêndulos acoplados |
| 11 | Treino de ouvido | — |

## Testes

```bash
npm test         # teoria musical, em Node
npm run test:e2e # percorre todos os módulos num browser e falha com qualquer erro de JS
                 # (uma vez, antes da primeira execução: npx playwright install chromium)
```

Regra do projeto: qualquer afirmação teórica que o app faça no ecrã tem de ter um teste em
`test/theory.test.mjs`.

## Estado

v1 completa e Fase A do plano v2 implementada (novo motor de áudio, gravidade tonal,
harmonógrafo). Plano completo em [`docs/PLANO-V2.md`](docs/PLANO-V2.md); convenções de
desenvolvimento em [`CLAUDE.md`](CLAUDE.md).
