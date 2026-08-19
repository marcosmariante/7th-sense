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
| 5 | Fita de vozes | fitas paralelas |
| 6 | Métrica e subdivisão | roda rítmica |
| 7 | Harmonógrafo | pêndulos acoplados |
| 8 | Ritmo | colar de ataques, ritmo harmónico, swing |
| 9 | Harmonia funcional | ciclo de quintas |
| 10 | Melodia sobre harmonia | piano roll colorido |
| 11 | Caminhos melódicos | curvas altura×tempo |
| 12 | Gravidade tonal | relevo de potencial (aceita microfone) |
| 13 | Hélice de alturas | hélice (aceita microfone) |
| 14 | Motivo e forma | contorno |
| 15 | Curva de energia | três curvas sobre a forma |
| 16 | Treino de ouvido | repetição espaçada SM-2 |

## Idiomas

Português europeu, português do Brasil e inglês, no seletor da barra lateral. A variante
brasileira é gerada por adaptação de vocabulário; o inglês cobre a interface, e o corpo de texto
dos módulos aparece em português com um aviso enquanto não estiver traduzido.

## Testes

```bash
npm test         # teoria musical, em Node
npm run test:e2e # percorre todos os módulos num browser e falha com qualquer erro de JS
                 # (uma vez, antes da primeira execução: npx playwright install chromium)
```

Regra do projeto: qualquer afirmação teórica que o app faça no ecrã tem de ter um teste em
`test/theory.test.mjs`.

## Estado

Fases A, B e C implementadas: motor de áudio próprio, sete visualizações novas, três idiomas,
acessibilidade, telemóvel, permalinks, repetição espaçada no treino e entrada por microfone. Plano completo em [`docs/PLANO-V2.md`](docs/PLANO-V2.md); convenções de
desenvolvimento em [`CLAUDE.md`](CLAUDE.md).
