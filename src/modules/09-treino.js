import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'treino',
  nav: '14 · Treino de ouvido',
  title: 'Treino',
  sub: 'Internalizar por jogo. Cinco minutos por dia batem uma hora por semana.',
  build(r) {
  r.appendChild(el('div','',`<p>Três jogos. Regra: responde <b>antes</b> de repetir o som. Repetir antes de arriscar treina a memória de curto prazo, não o reconhecimento.</p>`));
  function quiz(title,desc,items,playFn){
    const c=el('div','card'); r.appendChild(c);
    c.appendChild(el('h3',null,title)); c.appendChild(el('p','readout',desc));
    let ans=null, sc=0, n=0;
    const rw=el('div','row'); const rw2=el('div','row'); const ro=el('div','readout');
    c.appendChild(rw); c.appendChild(rw2); c.appendChild(ro);
    const next=()=>{ ans=Math.floor(Math.random()*items.length); playFn(items[ans]); ro.innerHTML='A ouvir… escolhe.'; };
    rw.appendChild(btn('▶ nova pergunta',next,'pri'));
    rw.appendChild(btn('repetir',()=>{ if(ans!=null) playFn(items[ans]); }));
    items.forEach((it,i)=>{ rw2.appendChild(btn(it.n,()=>{ if(ans==null){ro.innerHTML='Clica em "nova pergunta" primeiro.';return;}
      n++; const ok=(i===ans); if(ok)sc++;
      ro.innerHTML=(ok?'<span style="color:var(--ok)">✓ certo</span>':'<span style="color:var(--hot)">✗ era <b>'+items[ans].n+'</b></span>')
        +` &nbsp;·&nbsp; <span class="score">${sc}/${n} (${Math.round(sc/n*100)}%)</span>`;
      ans=null; })); });
  }
  quiz('Intervalos','Ascendentes, a partir de uma nota aleatória.',
    [3,4,5,6,7,8,9,10,11].map(s=>({n:IVL[s],s})),
    it=>{ stopAll(); const b=55+Math.floor(Math.random()*10), t=now()+0.05;
      note(b,t,0.6,0.14); note(b+it.s,t+0.55,0.9,0.14); note(b,t+1.7,1.1,0.11); note(b+it.s,t+1.7,1.1,0.11); });
  quiz('Cadências','Sempre em Dó. Ouve para onde a progressão chega.',
    [{n:'autêntica (V–I)',c:[[2,'m7'],[7,'dom7'],[0,'maj7']]},
     {n:'enganadora (V–vi)',c:[[2,'m7'],[7,'dom7'],[9,'m7']]},
     {n:'plagal (IV–I)',c:[[0,'maj7'],[5,'maj7'],[0,'maj7']]},
     {n:'meia cadência (→V)',c:[[0,'maj7'],[9,'m7'],[2,'m7'],[7,'dom7']]}],
    it=>{ stopAll(); const t=now()+0.05;
      it.c.forEach((ch,i)=>{ chord([48+ch[0]].concat(CH[ch[1]].map(x=>60+((ch[0]+x)%12))),t+i*0.95,1.15,0.075); }); });
  quiz('Métrica','Quatro compassos de claves. Conta os pulsos e sente a divisão.',
    [{n:'3/4',g:[2,2,2]},{n:'6/8',g:[3,3]},{n:'12/8',g:[3,3,3,3]},{n:'4/4',g:[2,2,2,2]},{n:'7/8',g:[3,2,2]}],
    it=>{ stopAll(); const bd=60/84, step=bd/it.g[0]; let t=now()+0.1;
      for(let bar=0;bar<4;bar++){ it.g.forEach(g=>{ for(let k=0;k<g;k++){ click(t,k===0); t+=step; } }); } });
  r.appendChild(el('div','note',`<p><b>Rotina sugerida (10 min/dia):</b> 3 min intervalos → 3 min cadências → 2 min métrica → 2 min a cantar o que erraste. Regista a percentagem numa nota; se não subir em duas semanas, o problema é o método, não o ouvido.</p>`));
  }
};
