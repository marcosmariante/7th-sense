import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'melodia',
  nav: '10 · Melodia sobre harmonia',
  title: 'Nota-alvo, tensão e nota a evitar',
  sub: 'A melodia não flutua sobre os acordes — ela negocia com eles.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Sobre cada acorde, as 12 notas dividem-se em três categorias funcionais: <b>notas do acorde</b> (repouso — servem de alvo, sobretudo em tempo forte), <b>tensões disponíveis</b> (9, 11, 13 e alterações — cor, sem destruir o acorde) e <b>notas a evitar</b> (formam 2ª menor com uma nota do acorde e turvam a harmonia; funcionam de passagem, nunca sustentadas).</p>
  <p>Clica na grelha para escrever uma melodia sobre um <code>ii–V–I</code> em Dó. As cores dizem-te em tempo real o que estás a fazer.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const CHS=[{n:'Dm7',ct:[2,5,9,0],tn:[4,7,11],av:[]},
             {n:'G7', ct:[7,11,2,5],tn:[9,1,3,6,4],av:[0]},
             {n:'Cmaj7',ct:[0,4,7,11],tn:[2,6,9],av:[5]}];
  const LO=60, HI=79, COLS=12;
  const grid=el('div','roll'); grid.style.gridTemplateColumns=`repeat(${COLS},1fr)`;
  const cells=[]; const state={};
  const hdr=el('div','row mt0');
  CHS.forEach(ch=>{ const s=el('span','tag',ch.n); s.style.minWidth='90px'; hdr.appendChild(s); });
  c.appendChild(hdr);
  for(let m=HI;m>=LO;m--){ for(let col=0;col<COLS;col++){
    const cell=el('div','cell'); const pc=m%12;
    if([1,3,6,8,10].indexOf(pc)>=0) cell.classList.add('blk');
    if(col%4===0) cell.classList.add('beat1');
    cell.dataset.m=m; cell.dataset.c=col;
    cell.onclick=()=>{ const k=m+':'+col;
      if(state[k]){delete state[k]; cell.className=cell.className.replace(/ on.*/,'');paint(cell,m,col,false);}
      else{state[k]=1;paint(cell,m,col,true); stopAll(); note(m,now()+0.02,0.5,0.14);} };
    paint(cell,m,col,false); grid.appendChild(cell); cells.push(cell); } }
  function paint(cell,m,col,on){
    const ch=CHS[Math.floor(col/4)], pc=((m%12)+12)%12;
    let cls='cell'; if([1,3,6,8,10].indexOf(pc)>=0) cls+=' blk'; if(col%4===0) cls+=' beat1';
    if(on){ cls+=' on '+(ch.ct.indexOf(pc)>=0?'ct':(ch.av.indexOf(pc)>=0?'av':(ch.tn.indexOf(pc)>=0?'tn':'av'))); }
    cell.className=cls;
  }
  c.appendChild(grid);
  c.appendChild(el('div','legend',`<span><i class="sw" style="background:var(--ok)"></i>nota do acorde (alvo)</span>
    <span><i class="sw" style="background:var(--acc)"></i>tensão disponível (cor)</span>
    <span><i class="sw" style="background:var(--hot)"></i>evitar em tempo forte</span>`));
  const rw=el('div','row'); c.appendChild(rw);
  const ro=el('div','readout','Escreve algo. Dica: coloca notas verdes nos tempos 1 (colunas com risco) e usa laranja no meio.'); c.appendChild(ro);
  rw.appendChild(btn('▶ tocar com acordes',()=>{
    stopAll(); const t=now()+0.06, sd=0.42;
    CHS.forEach((ch,i)=>{ const root=[2,7,0][i]; const ty=['m7','dom7','maj7'][i];
      chord(CH[ty].map(x=>48+((root+x)%12)+12),t+i*4*sd,4*sd*0.95,0.062); });
    Object.keys(state).forEach(k=>{ const [m,col]=k.split(':').map(Number);
      note(m,t+col*sd,sd*1.05,0.15); });
  },'pri'));
  rw.appendChild(btn('limpar',()=>{ Object.keys(state).forEach(k=>delete state[k]);
    cells.forEach(cl=>paint(cl,+cl.dataset.m,+cl.dataset.c,false)); }));
  rw.appendChild(btn('exemplo (guide tones)',()=>{
    Object.keys(state).forEach(k=>delete state[k]);
    const ex={0:65,1:64,2:65,3:69, 4:65,5:64,6:65,7:62, 8:64,9:62,10:64,11:71};
    Object.keys(ex).forEach(col=>{ state[ex[col]+':'+col]=1; });
    cells.forEach(cl=>paint(cl,+cl.dataset.m,+cl.dataset.c,!!state[cl.dataset.m+':'+cl.dataset.c]));
    ro.innerHTML='Exemplo: linha construída sobre <b>guide tones</b> — 3ª e 7ª de cada acorde. Repara que a melodia quase não salta: F→E é a 7ª de Dm7 virando 3ª de... na verdade F é 3ª de Dm7 e 7ª de G7. Uma nota, duas funções.';
  }));
  r.appendChild(el('div','note',`<p><b>Guide tones</b> (3ª e 7ª) são o esqueleto: são as notas que definem a qualidade do acorde e que se movem por meio tom entre acordes de um ii–V–I. Se escreveres a melodia apoiada nelas, ela soa "certa" mesmo sem ninguém tocar os acordes. Se quiseres que soe flutuante e moderna, apoia-te nas <i>tensões</i> em vez das notas do acorde — é a diferença entre Jobim e um hino.</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Escreve uma melodia de 12 notas usando só notas verdes. Depois reescreve a mesma melodia deslocando cada nota um grau acima na escala. Compara a tensão.</p>
  <p><b>2.</b> Regra de restrição: nenhuma nota repetida, âmbito máximo de uma 6ª. A limitação força contorno.</p>
  <p><b>3.</b> Aplica a uma balada que conheças bem: encontra na melodia as notas que caem em tensão (9ª, 11ª) sobre os acordes. São essas que dão o carácter suspenso da peça.</p>`));
  }
};
