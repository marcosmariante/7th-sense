import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'motivo',
  nav: '14 · Motivo e forma',
  title: 'Uma célula, seis transformações',
  sub: 'Como se escreve muito material a partir de quase nada.',
  build(r) {
  r.appendChild(el('div','',`
  <p>A unidade de composição não é a melodia, é o <b>motivo</b>: uma célula de 2 a 6 notas com um perfil rítmico e um contorno reconhecíveis. Uma peça inteira costuma ser um motivo submetido a transformações — é assim que se consegue variedade sem perder identidade — um eixo de identidade com expressão variável por baixo.</p>
  <p>As transformações canónicas são poucas e todas audíveis. Ouve cada uma contra a original.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 240, 'Contorno do motivo original sobreposto ao da transformação escolhida.');
  const rw=el('div','row'); c.appendChild(rw);
  const ro=el('div','readout'); c.appendChild(ro);
  const BASE={p:[0,5,4,2,0], d:[.5,.5,.5,.5,1]};
  const T={
   'original':{f:m=>m, d:'A célula. Perfil: sobe uma 4ª, desce por graus até voltar.'},
   'transposição':{f:m=>({p:m.p.map(v=>v+5),d:m.d}), d:'Mesmo contorno, outra altura. Preserva a identidade a 100%.'},
   'inversão':{f:m=>({p:m.p.map(v=>-v),d:m.d}), d:'Espelho vertical: o que subia desce. Reconhecível, mas com carácter oposto.'},
   'retrógrado':{f:m=>({p:m.p.slice().reverse(),d:m.d.slice().reverse()}), d:'Espelho horizontal. É a transformação menos audível — usa-a por estrutura, não por efeito.'},
   'retrógrado-inv.':{f:m=>({p:m.p.slice().reverse().map(v=>-v),d:m.d.slice().reverse()}), d:'Os dois espelhos juntos. Serialismo, mas também Bach.'},
   'aumentação':{f:m=>({p:m.p,d:m.d.map(v=>v*2)}), d:'Mesmas notas, dobro da duração. Faz o motivo virar "tema" — é o truque do clímax.'},
   'diminuição':{f:m=>({p:m.p,d:m.d.map(v=>v*0.5)}), d:'Metade da duração. Gera urgência; ótimo para acumular antes de uma resolução.'},
   'sequência':{f:m=>({p:m.p.concat(m.p.map(v=>v+2)).concat(m.p.map(v=>v+4)),
                       d:m.d.concat(m.d).concat(m.d)}), d:'O motivo repetido subindo. É a forma mais barata de construir tensão — e a mais fácil de abusar.'},
   'fragmentação':{f:m=>({p:[m.p[0],m.p[1],m.p[0],m.p[1],m.p[0],m.p[1]],d:[.5,.5,.5,.5,.5,.5]}), d:'Fica-se só com o início da célula, repetido. É o que se faz na ponte antes do refrão.'}
  };
  let cur='original';
  const bs=Object.keys(T).map(k=>btn(k,()=>{cur=k;upd();play();},k===cur?'on':''));
  bs.forEach(b=>rw.appendChild(b));
  rw.appendChild(btn('▶ ouvir (original → variação)',()=>play(true),'pri'));
  function play(both){ stopAll(); let t=now()+0.06;
    if(both!==true){ const m=T[cur].f(BASE); m.p.forEach((v,i)=>{note(64+v,t,m.d[i]*0.95,0.14); t+=m.d[i]*0.62;}); return; }
    BASE.p.forEach((v,i)=>{note(64+v,t,BASE.d[i]*0.95,0.10); t+=BASE.d[i]*0.62;});
    t+=0.35; const m=T[cur].f(BASE);
    m.p.forEach((v,i)=>{note(64+v,t,m.d[i]*0.95,0.15); t+=m.d[i]*0.62;});
  }
  function upd(){ bs.forEach(b=>b.classList.toggle('on',b.textContent===cur));
    const m=T[cur].f(BASE);
    ro.innerHTML=`<b>${cur}</b> — ${T[cur].d}<br><span style="color:var(--dim)">alturas (semitons rel.): ${m.p.join(', ')} · durações: ${m.d.join(', ')}</span>`; }
  upd();
  loop(()=>{ const {w,h}=cv.fit(), x=cv.ctx; x.clearRect(0,0,w,h);
    const m=T[cur].f(BASE);
    const all=BASE.p.concat(m.p), lo=Math.min.apply(null,all)-1, hi=Math.max.apply(null,all)+1;
    const totO=BASE.d.reduce((a,b)=>a+b,0), totM=m.d.reduce((a,b)=>a+b,0), tot=Math.max(totO,totM);
    const pad=26, W=w-pad*2, H=h-pad*2;
    const Y=v=>pad+H-((v-lo)/(hi-lo))*H;
    function drawM(mm,col,alpha,lw){ let t=0; x.strokeStyle=col; x.globalAlpha=alpha; x.lineWidth=lw;
      mm.p.forEach((v,i)=>{ const x0=pad+(t/tot)*W, x1=pad+((t+mm.d[i])/tot)*W;
        x.beginPath(); x.moveTo(x0,Y(v)); x.lineTo(x1,Y(v)); x.stroke();
        x.beginPath(); x.arc(x0,Y(v),3.2,0,7); x.fillStyle=col; x.fill();
        if(i<mm.p.length-1){ x.beginPath(); x.moveTo(x1,Y(v)); x.lineTo(x1,Y(mm.p[i+1])); x.stroke(); }
        t+=mm.d[i]; });
      x.globalAlpha=1; }
    x.strokeStyle='#1b222a'; x.lineWidth=1;
    for(let v=Math.ceil(lo);v<=hi;v++){x.beginPath();x.moveTo(pad,Y(v));x.lineTo(w-pad,Y(v));x.stroke();}
    drawM(BASE,'#5ec4b6',0.35,1.6);
    drawM(m,'#e0a458',1,2.4);
    x.fillStyle='#6c7787'; x.font='11px ui-monospace,monospace';
    x.fillText('verde = original · laranja = variação',14,16);
  });
  r.appendChild(el('div','note',`<p><b>Forma</b> é o mesmo princípio numa escala maior: contraste e retorno. AABA (32 compassos, o padrão do songbook) funciona porque a secção B contrasta em harmonia e tessitura, e o último A soa a casa <i>porque</i> houve o B. Antes de escrever a letra ou o arranjo, decide o mapa formal e a duração de cada secção — é a decisão que mais determina se a música "anda".</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Escolhe um motivo de 3 notas. Escreve 16 compassos usando <i>só</i> transformações dele. Proibido material novo. Prazo: uma sessão.</p>
  <p><b>2.</b> Pega uma música que gostas e identifica o motivo do primeiro compasso. Depois marca onde ele reaparece transformado. Vais encontrar mais do que esperas.</p>
  <p><b>3.</b> Diminuição + sequência antes do refrão. É receita, mas funciona — usa uma vez conscientemente para perceber o mecanismo.</p>`));
  }
};
