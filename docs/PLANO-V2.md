# 7th Sense — plano da v2
### De curso ilustrado a instrumento artístico para público amplo

---

## 0. Diagnóstico honesto da v1

A v1 funciona como **curso ilustrado**: a teoria está correta, cada conceito tem forma e som, e a
progressão dos módulos faz sentido. Mas há três lacunas que a impedem de servir um público maior
e de ter valor artístico próprio:

1. **Fala com quem já tem o vocabulário.** Termos como "tríade", "grau", "tensão disponível"
   aparecem sem porta de entrada. Quem não estudou música desiste no módulo 1.
2. **As figuras são diagramas corretos, não objetos desejáveis.** Ninguém tira print de um
   polígono num círculo. Isso importa: uma figura que dá vontade de partilhar é uma figura que
   se memoriza.
3. **Mostra estados, não caminhos.** Vê-se *o que é* um acorde, uma escala, um motivo — mas
   quase nunca o **movimento entre** eles. E é exatamente aí que mora a composição.

O ponto (3) é o núcleo do pedido e o eixo desta v2.

---

## 1. Princípio de design

Três regras que decidem todas as dúvidas de implementação daqui para a frente:

- **Toda a forma é tocável.** Se a figura muda, tem de soar. Se soa, tem de se ver. Nunca um sem
  o outro.
- **Trajetória acima de estado.** Sempre que existir uma escolha entre desenhar um objeto e
  desenhar o caminho até ele, desenha-se o caminho.
- **A beleza é pedagogia, não decoração.** A forma bonita tem de ser a forma *verdadeira* — a
  gravidade tonal desenhada como gravidade, o toro do Tonnetz desenhado como toro. Nada de
  enfeite que minta sobre a estrutura.

---

## 2. As novas visualizações

O centro da v2. Oito peças, ordenadas por relação custo/impacto.

### 2.1 Campo de gravidade tonal — "órbitas" ★ prioridade máxima
As notas do acorde ativo tornam-se **poços de gravidade** no círculo cromático; as tensões,
depressões rasas; as notas a evitar, cristas. A melodia é uma **partícula** que se move nesse
campo, deixando rasto luminoso. A altura da nota mapeia distância ao centro; a resolução é,
literalmente, uma queda.

- *Por que funciona:* é a metáfora que todos os professores usam ("essa nota quer resolver") e
  que ninguém desenha. Aqui a metáfora vira mecânica real.
- *Interação:* arrastar a partícula e ouvir; largar e ver para onde ela cai sozinha; trocar o
  acorde por baixo e ver o campo deformar-se em tempo real com a nota parada.
- *Visual:* linhas de campo (curvas equipotenciais), rasto com decaimento, brilho aditivo.
- *Custo:* médio. Canvas 2D, campo escalar simples somado por nota.

### 2.2 Grafo de caminhos cromáticos — "como chegar a esta nota" ★ prioridade máxima
Escolhes **nota de partida** e **nota-alvo**. O app desenha *todas* as rotas possíveis como arcos
sobrepostos, cada família com a sua curvatura e cor:

| Rota | Descrição | Forma |
|---|---|---|
| direta | salto | corda reta |
| escalar | por graus do modo ativo | arco raso segmentado |
| cromática ascendente/descendente | meio tom a meio tom | espiral apertada |
| aproximação por baixo / por cima | sensível de um lado | gancho curto |
| cerco (*enclosure*) | acima, abaixo, alvo | laço fechado |
| duplo cromático | dois semitons do mesmo lado | espiral dupla |
| aproximação retardada | rodeia e adia | volta larga |
| arpejo | por notas do acorde | polígono parcial |

Clicar num arco toca a rota. Duas rotas ao mesmo tempo mostram-se sobrepostas para comparação.

- *Por que funciona:* é literalmente o vocabulário de improviso e de escrita melódica, e não
  existe nenhuma ferramenta popular que o desenhe. É o diferencial defensável do app.
- *Custo:* médio-baixo. Geração de rotas é combinatória simples; o trabalho está no desenho.

### 2.3 Hélice de alturas
Oitava = uma volta completa. Resolve a ambiguidade do círculo cromático (que confunde Dó3 com
Dó5) e mostra **altura e classe de altura ao mesmo tempo**. A melodia desenha-se como fita
contínua subindo pela hélice.

- *Uso:* substituir o piano roll do módulo 7 por esta vista opcional; o contorno melódico do
  módulo 8 ganha profundidade real.
- *Custo:* baixo em projeção 2.5D (sem WebGL).

### 2.4 Toro do Tonnetz
O retículo do módulo 4 é, matematicamente, um **toro** — fecha em si mesmo nos dois eixos.
Renderizar o toro e enrolar nele o caminho P/L/R torna visível o que a grelha plana esconde: o
ciclo hexatônico vira um anel fechado, o ciclo octatônico outro. Ver o caminho fechar-se é o
momento "ah" do módulo.

- *Custo:* alto (WebGL ou projeção com oclusão). **Fazer por último.**

### 2.5 Harmonógrafo rítmico
Curvas de harmonógrafo (dois pêndulos acoplados) alimentadas pelas razões da métrica: 3:2, 4:3,
12:8, 7:4. A polirritmia deixa de ser uma roda com pontos e passa a ser um desenho contínuo que
se fecha — ou não — consoante a razão. Cada compasso tem literalmente a sua assinatura visual.

- *Bónus:* é a peça mais "arte generativa" do conjunto e a mais partilhável. Exportar como PNG
  quadrado dá um objeto gráfico com valor próprio.
- *Custo:* baixo. Matemática de três linhas, resultado desproporcional.

### 2.6 Morfose de escalas
Transição animada entre dois colares (jônio → lídio → lídio♭7 …) mostrando **qual conta se move
e por quanto**. É condução de vozes aplicada a escalas em vez de acordes — um conceito que quase
nunca se ensina e que explica de imediato por que certos modos soam vizinhos.

### 2.7 Fita de condução de vozes
Uma progressão inteira desenhada como feixe de 3–4 fitas paralelas ao longo do tempo, que se
cruzam e se aproximam. Suavidade = beleza visual = beleza sonora, de forma direta. Vê-se num
segundo qual voz está a saltar e a estragar a linha.

### 2.8 Modo atrator (generativo)
O app toca-se a si próprio: caminho guiado no Tonnetz, melodia gerada pelo campo de gravidade,
métrica sorteada. Serve três coisas ao mesmo tempo — demonstração para quem chega, protetor de
ecrã bonito, e **motor de partilha** (exportar 15 s em GIF/vídeo com som).

---

## 3. Áudio à altura do visual

O oscilador triangular atual é aceitável para demonstrar intervalos e insuportável para ficar a
ouvir. Sem isto, nenhuma das visualizações se sustenta:

- **Timbres:** corda pinçada por Karplus-Strong (guitarra/harpa), um pad por síntese subtrativa,
  percussão por ruído filtrado. Três timbres chegam.
- **Espaço:** reverb por convolução com resposta de impulso sintética (ruído com decaimento
  exponencial) — barato e transforma a experiência.
- **Humanização:** ±8 ms de desvio de tempo e ±10 % de velocity. Elimina o efeito "MIDI de 1997".
- **Mistura:** bus com compressor suave e limitador; fim dos estalos ao sobrepor eventos.
- **Agendamento:** *look-ahead scheduler* (janela de 100 ms, tick de 25 ms) em vez de `setInterval`
  direto — corrige o desvio rítmico em separadores em segundo plano.

---

## 4. Tornar público

| Frente | O que fazer | Porquê |
|---|---|---|
| **Idiomas** | Extrair todas as strings para um objeto único; PT-BR, PT-PT e EN | Público global; custo baixo se feito antes de crescer |
| **Entrada** | Primeiro ecrã: uma figura a mexer + um botão. Zero texto antes do primeiro som | Reduz a barreira do jargão |
| **Jargão** | Cada termo técnico com *tooltip* de uma linha | Deixa o leigo entrar sem diluir o conteúdo |
| **Percurso** | Progresso guardado por *export/import* JSON ou estado na URL | Sem `localStorage` (não funciona em artifacts) |
| **Móvel** | Toque em vez de *hover*, alvos ≥44 px, tipografia maior, canvas responsivo | Metade do público vai chegar por telemóvel |
| **Acessibilidade** | Paleta segura para daltonismo, `prefers-reduced-motion`, navegação por teclado, descrição textual de cada figura | Correto, e obrigatório se algum dia for institucional |
| **Partilha** | Permalink com estado (`#tonnetz=C&path=PLPL`), exportar figura em PNG, exportar MIDI | O motor de crescimento é a figura partilhada, não o texto |
| **Créditos** | Página com fontes teóricas (Riemann/Cohn para o Tonnetz, Lerdahl para o espaço tonal) | Credibilidade junto de quem sabe |

**Nota jurídica:** não incluir melodias ou letras protegidas. Todos os exemplos devem ser
progressões genéricas, material próprio ou domínio público. Referir peças pelo nome é seguro;
reproduzir a melodia não é.

---

## 5. A ponte para a criação

O que transforma o app de "estudo" em "ferramenta que se abre todos os dias":

- **Gerador de restrições** — sorteia modo + métrica + transformação motívica + cadência-alvo e
  dá um cronómetro de 20 min. Uma ideia por dia, sem página em branco.
- **Caderneta** — tudo o que se cria dentro dos módulos (melodias no piano roll, progressões no
  Tonnetz, motivos) fica guardado numa lista exportável.
- **Exportar MIDI** — o passo que liga o app a qualquer DAW. Com um servidor MCP do Ableton
  ligado, pode ir direto para uma track.
- **Analisador** — colar uma cifra e ver a progressão no Tonnetz, no ciclo de quintas e com
  diagnóstico funcional automático (que acordes são empréstimo, onde estão as dominantes
  secundárias, qual voz salta).

---

## 6. Faseamento

**Fase A — o salto artístico (≈ 1 semana)**
Áudio novo (§3) + Campo de gravidade (§2.1) + Harmonógrafo (§2.5).
*Critério de pronto:* alguém que não sabe música abre, mexe 30 s e quer mostrar a alguém.

**Fase B — o diferencial (≈ 1 semana)**
Grafo de caminhos cromáticos (§2.2) + Hélice de alturas (§2.3) + Fita de condução de vozes (§2.7).
*Critério de pronto:* um músico de jazz olha e diz "isto não existe em lado nenhum".

**Fase C — público (≈ 1 semana)**
Idiomas, entrada sem jargão, móvel, acessibilidade, permalinks, exportar PNG.
*Critério de pronto:* funciona bem num telemóvel, em inglês, para quem nunca estudou música.

**Fase D — criação (≈ 1 semana)**
Gerador de restrições, caderneta, exportar MIDI, analisador de cifras.
*Critério de pronto:* usa-se para escrever, não só para estudar.

**Fase E — o luxo**
Toro do Tonnetz (§2.4), modo atrator com exportação de vídeo (§2.8), morfose de escalas (§2.6).

Ordem defensável: A e B geram o valor único; C multiplica o alcance; D cria o hábito de uso.
Fazer C antes de A é o erro clássico — distribuir bem uma coisa que ainda não impressiona.

---

## 7. Decisões técnicas a tomar já

- **Ficheiro único vs build.** A v1 tem ~58 kB. As fases A–B levam-no a ~150 kB, ainda gerível
  num ficheiro. A partir daí, passar a módulos ES + `esbuild` para um único HTML final.
  *Ponto de corte: 150 kB ou o momento em que houver traduções.*
- **WebGL:** só para o toro (§2.4). Tudo o resto em canvas 2D, que é mais leve, mais portável e
  suficiente.
- **Escopo:** isto pode facilmente virar três apps (curso, instrumento, DAW). A definição a manter
  é: **instrumento de estudo com saída para MIDI**. Não é um LMS, não é um sequenciador.
- **Estado:** um único objeto de estado serializável para URL. Decidir isto antes da Fase C, ou
  a refatoração dói.

---

## 8. Como medir se resultou

- Alguém sem formação musical completa o módulo 1 sem abandonar.
- A figura do harmonógrafo ou da gravidade é partilhada por alguém que não conheces.
- Um músico usa o gerador de restrições duas semanas seguidas.
- O ficheiro exportado em MIDI abre numa DAW e é usado numa peça real.
