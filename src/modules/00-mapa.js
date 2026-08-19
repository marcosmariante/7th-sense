import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'mapa',
  nav: 'O mapa',
  title: 'O mapa do curso',
  sub: 'Como os módulos se encadeiam — e por que nesta ordem.',
  build(r) {
  r.appendChild(el('div','card',`
  <p>Cada módulo tem <b>três camadas</b>: o conceito escrito, uma <b>forma geométrica</b> que o torna visível, e o <b>som</b> do mesmo objeto. A regra do app é: nunca ler sobre algo sem ouvir e ver.</p>
  <table>
   <tr><th>#</th><th>Módulo</th><th>Ideia central</th><th>Forma</th></tr>
   <tr><td class="m">1</td><td>Frequência e intervalo</td><td>Consonância é razão simples entre números</td><td class="m">Lissajous</td></tr>
   <tr><td class="m">2</td><td>Roda cromática e modos</td><td>Escala é um colar; modo é uma rotação dele</td><td class="m">polígono no círculo</td></tr>
   <tr><td class="m">3</td><td>Acordes</td><td>Empilhamento de terças = simetria no círculo</td><td class="m">polígono inscrito</td></tr>
   <tr><td class="m">4</td><td>Condução de vozes</td><td>Mover 1 nota, não 3 — o espaço Tonnetz</td><td class="m">retículo triangular</td></tr>
   <tr><td class="m">5</td><td>Fita de vozes</td><td>Voicing é o percurso de cada linha</td><td class="m">fitas paralelas</td></tr>
   <tr><td class="m">6</td><td>Métrica e subdivisão</td><td>12/8 vs 3/4: pulso × divisão interna</td><td class="m">roda rítmica</td></tr>
   <tr><td class="m">7</td><td>Harmonógrafo</td><td>Cada métrica tem assinatura visual</td><td class="m">pêndulos acoplados</td></tr>
   <tr><td class="m">8</td><td>Ritmo</td><td>Padrão rítmico é um colar; ritmo harmónico é outra dimensão</td><td class="m">colar de ataques</td></tr>
   <tr><td class="m">9</td><td>Harmonia funcional</td><td>Tensão, resolução, engano, dominantes secundárias</td><td class="m">ciclo de quintas</td></tr>
   <tr><td class="m">10</td><td>Melodia sobre harmonia</td><td>Nota-alvo, tensão, nota a evitar</td><td class="m">piano roll colorido</td></tr>
   <tr><td class="m">11</td><td>Caminhos melódicos</td><td>Nove maneiras de chegar à mesma nota</td><td class="m">curvas altura×tempo</td></tr>
   <tr><td class="m">12</td><td>Gravidade tonal</td><td>Resolver é cair — e podes cantar para dentro do campo</td><td class="m">relevo de potencial</td></tr>
   <tr><td class="m">13</td><td>Hélice de alturas</td><td>Altura e classe de altura ao mesmo tempo</td><td class="m">hélice</td></tr>
   <tr><td class="m">14</td><td>Motivo e forma</td><td>Uma célula, várias transformações</td><td class="m">contorno</td></tr>
   <tr><td class="m">15</td><td>Curva de energia</td><td>Como a peça distribui energia no tempo</td><td class="m">três curvas sobre a forma</td></tr>
   <tr><td class="m">16</td><td>Treino</td><td>Repetição espaçada: rever antes de esquecer</td><td class="m">—</td></tr>
  </table>`));
  r.appendChild(el('div','note',`<p><b>Como usar:</b> um módulo por sessão de estudo, na ordem. Faz o "Treino" de cada um <i>antes</i> de avançar — o conceito só entra pelo ouvido, o texto é só o andaime. Meta realista: 16 sessões de 40 min — cerca de três semanas a um módulo por dia útil.</p>`));
  r.appendChild(el('div','card tight',`<p style="margin:0;color:var(--dim);font-size:13px">Áudio: clica em qualquer botão de som para desbloquear o Web Audio (o navegador exige um clique). Os módulos 12 e 13 aceitam microfone — nesse caso o browser vai pedir permissão.</p>`));
  }
};
