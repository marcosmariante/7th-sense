# 7th Sense — banco de ideias

Ideias para além das Fases C, D e E do `PLANO-V2.md`. Ordenadas por relação valor/custo dentro de
cada secção. Nada aqui é compromisso — é material para escolher.

---

## 0. A discordância primeiro

Há 15 módulos, e o app só existe em português europeu, só funciona bem em ecrã grande, e não tem
qualquer adaptação para quem não sabe ler "tensão disponível". **Acrescentar um 16º módulo agora
é a coisa menos útil que se pode fazer.**

O trabalho de maior retorno neste momento é a Fase C — i18n, telemóvel, acessibilidade, primeiro
ecrã sem jargão. É menos entusiasmante do que inventar visualizações, e é o que decide se isto
serve alguém além de quem o escreveu.

Tudo o que vem abaixo pressupõe a Fase C feita.

---

## 1. Entrada ao vivo — a mudança de natureza

Neste momento o app **mostra**. Com entrada ao vivo, o app **responde**. É a diferença entre um
livro ilustrado e um espelho, e é de longe a ideia com maior impacto desta lista.

### 1.1 Microfone com deteção de altura ★★★
`getUserMedia` + deteção de f0 por autocorrelação (YIN ou MPM, ~80 linhas). Depois:

- **canta ou toca para dentro do campo de gravidade** e vê a tua nota como a partícula, em tempo
  real, com o relevo do acorde por baixo. Percebes na hora que notas estás a evitar sem saber.
- **a tua frase desenhada na hélice**, com o âmbito e o contorno reais em vez de um preset.
- **afinação em cents** contra o temperamento igual e contra a série harmónica — liga-se
  diretamente ao módulo 1.
- **treino de ouvido a sério**: em vez de escolher um botão, cantas a resposta.

Riscos: latência, ruído de fundo, e deteção instável em notas graves. Mitigar com um limiar de
confiança e mostrar "sem sinal" em vez de números a saltar.

### 1.2 Web MIDI ★★
`navigator.requestMIDIAccess()`. Um teclado ligado alimenta todos os módulos: acordes tocados
aparecem no Tonnetz, progressões tocadas viram fitas de condução de vozes, notas tocadas viram
rotas no módulo dos caminhos. Custo baixo, ganho grande para quem tem teclado.

### 1.3 Análise de um ficheiro MIDI ou de áudio arrastado para a página ★★
Arrastar um MIDI: extrair acordes e melodia, e passá-los por todos os módulos analíticos. É o
"analisador" da Fase D, mas com uma porta de entrada muito mais larga do que colar cifras.

---

## 2. Buracos no currículo

O que o app ensina bem: altura, intervalo, escala, acorde, condução de vozes, função. O que não
ensina de todo:

### 2.1 Ritmo a sério ★★★
O módulo da métrica trata de compasso. Não trata de **ritmo**. Falta:

- **célula rítmica e as suas transformações** — deslocamento, aumentação, diminuição, elisão.
  É o módulo 13 (motivo) aplicado ao tempo, e a maior parte da música popular do mundo é feita
  disso e não de motivos melódicos.
- **clave e padrões de sino** — 3-2 e 2-3, tresillo, o padrão de 12/8 africano. Desenháveis como
  colares de contas exatamente como as escalas no módulo 2 — e a analogia é real: são conjuntos
  assimétricos num círculo, com as mesmas propriedades de rotação. Esta é uma das melhores
  ideias desta lista, porque reaproveita uma metáfora que o app já ensinou.
- **ritmo harmónico** — a que velocidade os acordes mudam, independentemente do compasso. A mesma
  progressão a um acorde por compasso, dois por compasso e um por dois compassos: três músicas
  diferentes. Isto foi discutido na origem do projeto e nunca entrou.
- **microtiming** — o swing como razão numérica (57:43, 60:40) em vez de "feeling".

### 2.2 Curva de energia e forma no tempo ★★★
O módulo 13 fala de forma em duas frases. Nada no app mostra a **arquitetura temporal** de uma
peça, que é o que decide se ela funciona.

Proposta: um editor de curva onde se desenham três linhas ao longo de uma forma (AABA, verso-
refrão, etc.) — **densidade**, **registo** e **dinâmica** — e o app sonifica um esboço com essa
curva. O ponto pedagógico: quase toda a música que "não anda" tem as três linhas planas, e quase
todo o clímax eficaz é as três a subirem juntas depois de terem descido juntas.

### 2.3 Medidor de turvação por registo ★★★
Ninguém ensina isto e é calculável: uma terça menor soa bem no agudo e soa a lama duas oitavas
abaixo, porque os parciais caem dentro da mesma banda crítica. Dá para calcular a rugosidade de
um voicing a partir da série harmónica (modelo de Plomp–Levelt) e mostrar um **mapa de calor**:
o mesmo acorde percorrendo o registo, com as zonas turvas a vermelho.

Liga o módulo 1 (série harmónica) ao módulo 5 (voicing) e resolve um problema prático real de
arranjo. É provavelmente a ideia mais original desta lista a seguir aos caminhos melódicos.

### 2.4 Harmonia não funcional ★★
O app ensina tonalidade funcional e Tonnetz. Falta o meio-termo que a música popular usa todos os
dias: **pedal e bordão**, **planing** (acordes paralelos), **harmonia quartal**, **ostinato**.
São as ferramentas de quem quer soar modal sem soar a exercício.

### 2.5 Prosódia — texto e ritmo ★★
Praticamente nenhuma ferramenta trata disto, e é metade do ofício de quem escreve canção.
Escreve-se uma frase, mapeiam-se as sílabas sobre uma métrica, e o app assinala **colisões de
acento**: sílaba átona em tempo forte, tónica em contratempo. Funciona com regras simples de
acentuação e não precisa de dicionário completo.

### 2.6 Contraponto a duas vozes ★
Movimento contrário, oblíquo, paralelo — e por que as quintas paralelas soam a fusão em vez de
duas linhas. Complementa o módulo 5 pelo lado que falta.

---

## 3. Fazer a aprendizagem pegar

### 3.1 Repetição espaçada no treino ★★★
O módulo 14 é um quiz sem memória. Com um algoritmo simples de repetição espaçada (SM-2 ou
Leitner de cinco caixas), cada intervalo/cadência/métrica passa a ter um agendamento próprio, e o
app volta a perguntar exatamente aquilo que estás prestes a esquecer.

Custo: baixo (200 linhas e um objeto de estado exportável). Efeito na retenção: enorme. É a
diferença entre um brinquedo e um método.

### 3.2 Diagnóstico em vez de pontuação ★★
Em vez de "7/10", dizer: "erras sistematicamente 6ª maior contra 5ª justa em contexto descendente".
Os dados já existem — falta agregá-los e escrever as frases.

### 3.3 Percursos ★★
Os mesmos 15 módulos, três ordens: **para quem escreve canção**, **para quem improvisa**, **para
quem produz**. Muda a ordem, a introdução e os exercícios; não muda o código dos módulos. É a
maneira mais barata de servir públicos diferentes sem escrever conteúdo novo.

### 3.4 Caderno por módulo ★
Um bloco de notas por conceito, exportável em Markdown. Quem estuda a sério anota; quem anota
volta.

---

## 4. O lado artístico

### 4.1 Modo performance ★★
Ecrã cheio, sem interface, visuais a reagir ao microfone. Serve para projeção em concerto — o que
liga a ferramenta de estudo à prática artística em vez de as manter separadas. O harmonógrafo e o
campo de gravidade já são material suficiente para isto.

### 4.2 Exportar vídeo curto ★★
15 segundos em WebM via `MediaRecorder` sobre o canvas, com o áudio do próprio app. Uma figura
bonita e silenciosa partilha-se mal; com som, partilha-se sozinha.

### 4.3 Impressão ★
As figuras do harmonógrafo em alta resolução (SVG ou canvas 4×) dão cartazes. É uma saída
inesperada e barata para um projeto de teoria musical.

### 4.4 Paleta e identidade ★
Neste momento a paleta é funcional. Uma identidade visual própria — e uma variante em fundo claro,
que também é o que a acessibilidade pede — faz o app parecer um objeto pensado em vez de uma
ferramenta interna.

---

## 5. Técnico

- **Estado serializável único** — decidir antes da Fase C, ou os permalinks obrigam a refazer tudo.
- **Divisão do bundle** — acima de ~150 kB, carregar módulos por rota.
- **Motor de áudio em AudioWorklet** — necessário se a deteção de altura entrar; o thread principal
  não chega.
- **Testes visuais de regressão** — capturar cada canvas e comparar; as visualizações partem em
  silêncio, sem lançar erros.
- **Um `ROUTES`-like para tudo** — os caminhos melódicos ficaram bem porque a lógica é dados, não
  código de desenho. Vale a pena aplicar o mesmo padrão aos outros módulos: dados testáveis
  primeiro, desenho depois.

---

## 6. O que eu cortaria

- **O toro do Tonnetz (Fase E).** É a ideia mais cara da lista toda — WebGL, oclusão, interação 3D
  — e a que menos ensina por unidade de esforço. O retículo plano já transmite 90 % da ideia. Só
  vale a pena se o app vier a ter um módulo inteiro sobre transformações neo-riemannianas.
- **Mais presets em módulos existentes.** É a forma mais fácil de parecer que se está a trabalhar
  sem acrescentar nada.
- **Qualquer módulo que não responda a esta pergunta:** *o que é que isto me deixa escrever que eu
  não escrevia antes?* Se a resposta for "fico a saber mais", é um artigo, não um módulo.

---

## 7. Se fosse escolher três

1. **Fase C inteira** — sem isto o resto não chega a ninguém.
2. **Entrada por microfone** (§1.1) — muda a natureza do app.
3. **Módulo de ritmo com clave como colar** (§2.1) — o maior buraco do currículo, resolvido com
   uma metáfora que o app já ensinou.

E, se sobrar espaço, o **medidor de turvação** (§2.3), que é pequeno e não existe em mais lado
nenhum.
