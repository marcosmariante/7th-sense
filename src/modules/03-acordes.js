import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'acordes',
  nav: '3 · Acordes',
  title: 'Acordes como polígonos',
  sub: 'Empilhar terças é desenhar figuras no círculo — e cada figura tem uma função.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Um acorde é um subconjunto do círculo. Tríades maiores e menores são <b>triângulos escalenos</b> — assimétricos, logo têm orientação, logo têm raiz clara. O diminuto de 4 notas e o aumentado são <b>polígonos regulares</b>: perfeitamente simétricos, logo ambíguos — não sabes qual nota é a raiz, e é exatamente por isso que servem de pivô para modular para qualquer lugar.</p>
  <p>Regra prática que vale mais que decorar cifras: <b>simetria = ambiguidade = instabilidade útil</b>.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 330, 'Roda cromática com o acorde selecionado desenhado como polígono inscrito.');
  const rw=el('div','row'); c.appendChild(rw);
  const rw2=el('div','row'); c.appendChild(rw2);
  const ro=el('div','readout'); c.appendChild(ro);
  let type='maj', root=0;
  const keys=Object.keys(CH);
  const tbs=keys.map(k=>btn(k,()=>{type=k;upd();play();}));
  tbs.forEach(b=>rw.appendChild(b));
  rw2.appendChild(el('span','tag','fundamental'));
  const sel=el('select'); PC.forEach((p,i)=>{const o=el('option',null,p); o.value=i; sel.appendChild(o);});
  sel.onchange=()=>{root=+sel.value; upd(); play();}; rw2.appendChild(sel);
  rw2.appendChild(btn('▶ bloco',()=>play(),'pri'));
  rw2.appendChild(btn('▶ arpejo',()=>{stopAll(); const s=CH[type]; let t=now()+0.05;
     s.forEach(iv=>{note(60+root+iv,t,0.6,0.13); t+=0.22;});}));
  function pcs(){ return CH[type].map(i=>(root+i)%12); }
  function upd(){ tbs.forEach((b,i)=>b.classList.toggle('on',keys[i]===type));
    const s=CH[type];
    const sym = (type==='dim7'||type==='aug');
    ro.innerHTML=`<b>${PC[root]}${type==='maj'?'':(type==='min'?'m':type)}</b> — ${CH_LBL[type]} · notas: <b>${s.map(i=>PC[(root+i)%12]).join(' ')}</b> · empilhamento: <b>${s.map((v,i)=>i?IVL[v-s[i-1]]:null).filter(Boolean).join(' + ')}</b>${sym?' · <span style="color:var(--acc3)">polígono regular → sem raiz definida, serve de pivô</span>':''}`;
  }
  function play(){ stopAll(); chord(CH[type].map(i=>60+root+i),now()+0.05,2.0,0.10); }
  loop(()=>{ const {w,h}=cv.fit(); drawWheel(cv.ctx,w,h,pcs(),root,
    {stroke:(type==='dim7'||type==='aug')?'#b98be0':'#5ec4b6', fill:(type==='dim7'||type==='aug')?'rgba(185,139,224,.13)':'rgba(94,196,182,.13)'}); });
  upd();
  r.appendChild(el('div','note',`<p><b>Aplicação direta em "Send in the Clowns":</b> a peça vive de acordes de 4 notas (maj7, m7, dom7) em vez de tríades. Isso não é enfeite — a 7ª é a nota que cria a <i>direção</i>. Num dom7, o trítono entre a 3ª e a 7ª é o que pede resolução; tira a 7ª e o acorde deixa de puxar.</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Toca C7 e observa: onde está o trítono? (Mi–Si♭). Agora toca F♯7 — o mesmo trítono, invertido (Lá♯–Mi). É por isso que F♯7 substitui C7. Essa é a <b>substituição por trítono</b>, e nasce toda da simetria.</p>
  <p><b>2.</b> Pega um acorde dim7 e reharmoniza: ele resolve para 4 tônicas diferentes. Encontra as quatro.</p>
  <p><b>3.</b> Regra de 5 minutos por dia: toca a mesma tríade nas 12 fundamentais dizendo em voz alta as notas. Sem isso, nada do resto entra.</p>`));
  }
};
