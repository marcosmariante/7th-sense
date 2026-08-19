import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'modos',
  nav: '2 · Roda cromática e modos',
  title: 'Escalas como colares, modos como rotações',
  sub: 'O mesmo conjunto de sete notas, sete centros de gravidade diferentes.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Dispõe as 12 alturas num círculo. Uma escala maior é um <b>colar</b> assimétrico de contas: 2-2-1-2-2-2-1. Essa assimetria é o que faz a tonalidade funcionar — se o colar fosse simétrico (tom inteiro, cromática, diminuta) nenhuma nota teria posição privilegiada, e não haveria "casa" para voltar.</p>
  <p>Um <b>modo</b> não é uma escala nova: é o mesmo colar com outra conta declarada como tônica. Toda a diferença de cor vem de onde caem os dois meios-tons em relação a esse novo centro. Alterna abaixo entre as duas visões — vais ver o polígono <i>girar</i> ou <i>deformar</i> conforme fixas o colar ou a tônica.</p>`));

  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 340, 'Roda cromática de doze pontos com as notas da escala ligadas num polígono.');
  const rw=el('div','row'); c.appendChild(rw);
  const rw2=el('div','row'); c.appendChild(rw2);
  const ro=el('div','readout'); c.appendChild(ro);
  let mi=0, keepNecklace=false, root=0;
  const mbs=MODES.map((m,i)=>btn(m.n.split(' ')[0],()=>{mi=i;upd();play();}));
  mbs.forEach(b=>rw.appendChild(b));
  rw2.appendChild(el('span','tag','visão'));
  const bA=btn('fixar tônica em C',()=>{keepNecklace=false;upd();});
  const bB=btn('fixar colar (Dó maior)',()=>{keepNecklace=true;upd();});
  rw2.appendChild(bA); rw2.appendChild(bB);
  rw2.appendChild(btn('▶ ouvir escala',()=>play(),'pri'));
  function cur(){ const m=MODES[mi];
    if(keepNecklace){ root=[0,2,4,5,7,9,11][mi]; return {root, pcs:[0,2,4,5,7,9,11].slice().sort((a,b)=>a-b)}; }
    root=0; return {root, pcs:m.s.slice()}; }
  function upd(){
    mbs.forEach((b,i)=>b.classList.toggle('on',i===mi));
    bA.classList.toggle('on',!keepNecklace); bB.classList.toggle('on',keepNecklace);
    const s=cur(), m=MODES[mi];
    const names=m.s.map(x=>PC[(s.root+x)%12]).join(' ');
    ro.innerHTML=`<b>${m.n}</b> em ${PC[s.root]} — ${names} · <span style="color:var(--dim)">${m.c}</span><br>
      intervalos: <b>${m.s.map((v,i)=>((m.s[(i+1)%7]??12)-v+12)%12||1).map(v=>v).join('-')}</b> · meios-tons entre graus ${m.s.map((v,i,a)=>((a[(i+1)%7]??12)-v+12)%12===1?(i+1)+'→'+((i+1)%7+1):null).filter(Boolean).join(' e ')}`;
  }
  function play(){ stopAll(); const s=cur(); arp(s.pcs.map(p=>(s.root+p)%12),s.root,now()+0.05,0.24,48+12); }
  loop(()=>{ const {w,h}=cv.fit(); const s=cur();
    drawWheel(cv.ctx,w,h,s.pcs.map(p=>(s.root+p)%12),s.root); });
  upd();

  r.appendChild(el('div','note',`<p><b>O que realmente muda a cor de um modo</b> são duas notas: o <b>3º grau</b> (define maior/menor) e a nota "característica" — a que difere do modo maior ou menor mais próximo. Dórico = menor com 6ª maior. Lídio = maior com 4ª aumentada. Mixolídio = maior com 7ª menor. Frígio = menor com 2ª menor. Se queres soar modal e não tonal, essa nota característica tem de aparecer <i>cedo</i> e o V7 tem de ficar de fora.</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> No teu instrumento, fica num pedal de Dó (corda solta, bordão ou nota sustentada) e toca cada modo por cima, 1 minuto cada. Não toques acordes — só o pedal e a linha. É o teste mais honesto de cor modal.</p>
  <p><b>2.</b> Escolhe 2 modos e escreve 4 compassos de melodia em cada, usando o <i>mesmo ritmo</i>. Compara. Toda a diferença que ouvires é harmônica, não rítmica.</p>
  <p><b>3.</b> Diagnóstico: toca uma progressão qualquer só com acordes do colar de Dó maior, mas começando e terminando em Ré menor. Se soar dórico, ótimo. Se escorregar para Dó maior, descobre qual acorde puxou — provavelmente um G7.</p>`));
  }
};
