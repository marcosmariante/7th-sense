import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'tonnetz',
  nav: '4 · Condução de vozes',
  title: 'O Tonnetz: mover uma nota, não três',
  sub: 'O espaço onde acordes distantes ficam vizinhos.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Compositores não pensam "de Dó maior vou para Mi menor". Pensam <b>que voz se mexe e para onde</b>. O Tonnetz é o mapa desse pensamento: um retículo onde o eixo horizontal são 5ªs justas e o diagonal são 3ªs maiores. Cada triângulo é uma tríade, e triângulos que partilham um lado partilham <b>duas notas</b> — a passagem entre eles move uma única voz, por um ou dois semitons.</p>
  <p>Três movimentos geram tudo: <b>P</b> (paralelo: C↔Cm, move a 3ª), <b>L</b> (troca de sensível: C↔Em, move a fundamental), <b>R</b> (relativo: C↔Am, move a 5ª). Encadeia-os e chegas a qualquer acorde do sistema por passos mínimos — é a lógica por trás de Wagner, do Radiohead e das reharmonizações que soam "inevitáveis" sem serem funcionais.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 380, 'Retículo triangular do Tonnetz com a tríade ativa realçada.');
  const rw=el('div','row'); c.appendChild(rw);
  const ro=el('div','readout'); c.appendChild(ro);
  let tri={root:0,q:'maj'}, prev=null, hi={x:0,y:0}, hist=[];
  const pcAt=(x,y)=>((7*x+4*y)%12+12)%12;
  function locate(t){
    let best=null;
    const target = t.q==='maj'? t.root : ((t.root-4)%12+12)%12;
    for(let y=-3;y<=3;y++) for(let x=-4;x<=4;x++){
      if(pcAt(x,y)===target){ const d=(x-hi.x)**2+(y-hi.y)**2; if(!best||d<best.d) best={x,y,d}; } }
    if(best) hi={x:best.x,y:best.y};
  }
  function notesOf(t){ return t.q==='maj'?[t.root,t.root+4,t.root+7]:[t.root,t.root+3,t.root+7]; }
  function nameOf(t){ return PC[t.root]+(t.q==='maj'?'':'m'); }
  function apply(op){
    prev={root:tri.root,q:tri.q};
    if(op==='P') tri={root:tri.root,q:tri.q==='maj'?'min':'maj'};
    if(op==='L') tri = tri.q==='maj' ? {root:(tri.root+4)%12,q:'min'} : {root:((tri.root+8)%12),q:'maj'};
    if(op==='R') tri = tri.q==='maj' ? {root:(tri.root+9)%12,q:'min'} : {root:((tri.root+3)%12),q:'maj'};
    hist.push(op); if(hist.length>8) hist.shift();
    locate(tri); play(); report(op);
  }
  function report(op){
    const a=notesOf(prev||tri).map(n=>((n%12)+12)%12).sort((p,q)=>p-q);
    const b=notesOf(tri).map(n=>((n%12)+12)%12).sort((p,q)=>p-q);
    const kept=a.filter(n=>b.indexOf(n)>=0);
    const gone=a.filter(n=>b.indexOf(n)<0), came=b.filter(n=>a.indexOf(n)<0);
    let mv='—';
    if(gone.length===1&&came.length===1){ let d=came[0]-gone[0]; if(d>6)d-=12; if(d<-6)d+=12;
      mv=`${PC[gone[0]]} → ${PC[came[0]]} (${d>0?'+':''}${d} semitom${Math.abs(d)>1?'s':''})`; }
    ro.innerHTML=`<b>${nameOf(tri)}</b>${op?` &nbsp;·&nbsp; operação <b>${op}</b> desde ${nameOf(prev)}`:''} · notas comuns mantidas: <b>${kept.map(n=>PC[n]).join(' ')||'—'}</b> · voz que se moveu: <b>${mv}</b><br><span style="color:var(--dim)">caminho: ${hist.join(' → ')||'—'}</span>`;
  }
  function play(){ stopAll(); const ns=notesOf(tri).map(n=>60+n); chord(ns,now()+0.03,1.5,0.10); }
  ['P','L','R'].forEach(o=>rw.appendChild(btn(o+(o==='P'?' · paralelo':o==='L'?' · sensível':' · relativo'),()=>apply(o),'pri')));
  rw.appendChild(btn('▶ ouvir',()=>play()));
  rw.appendChild(btn('reset',()=>{tri={root:0,q:'maj'};prev=null;hist=[];hi={x:0,y:0};locate(tri);report(null);}));
  rw.appendChild(btn('ciclo PL ×6',()=>{ let i=0; const id=setInterval(()=>{ apply(i%2?'L':'P'); if(++i>=6) clearInterval(id); },700); onCleanup(()=>clearInterval(id)); }));
  locate(tri); report(null);
  loop(()=>{ const {w,h}=cv.fit(), x=cv.ctx; x.clearRect(0,0,w,h);
    const CW=Math.min(86,w/6.4), CH2=CW*0.86, ox=w/2-hi.x*CW-hi.y*CW/2-CW/2, oy=h/2+hi.y*CH2;
    const P=(a,b)=>({x:ox+a*CW+b*CW/2, y:oy-b*CH2});
    // triângulo ativo
    const A=P(hi.x,hi.y), B=P(hi.x+1,hi.y), C2=P(hi.x,hi.y+1), D=P(hi.x+1,hi.y+1);
    x.beginPath();
    if(tri.q==='maj'){x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.lineTo(C2.x,C2.y);}
    else {x.moveTo(B.x,B.y);x.lineTo(C2.x,C2.y);x.lineTo(D.x,D.y);}
    x.closePath(); x.fillStyle=tri.q==='maj'?'rgba(224,164,88,.22)':'rgba(185,139,224,.22)';
    x.fill(); x.strokeStyle=tri.q==='maj'?'#e0a458':'#b98be0'; x.lineWidth=2; x.stroke();
    // arestas
    x.strokeStyle='#222a33'; x.lineWidth=1;
    for(let b=-3;b<=3;b++) for(let a=-4;a<=4;a++){
      const p0=P(a,b), p1=P(a+1,b), p2=P(a,b+1), p3=P(a+1,b-1);
      [[p0,p1],[p0,p2],[p0,p3]].forEach(([u,v])=>{x.beginPath();x.moveTo(u.x,u.y);x.lineTo(v.x,v.y);x.stroke();});
    }
    const act=notesOf(tri).map(n=>((n%12)+12)%12);
    for(let b=-3;b<=3;b++) for(let a=-4;a<=4;a++){
      const p=P(a,b); if(p.x<-20||p.x>w+20||p.y<-20||p.y>h+20) continue;
      const pc=pcAt(a,b), on=act.indexOf(pc)>=0;
      x.beginPath(); x.arc(p.x,p.y,on?15:11,0,7);
      x.fillStyle=on?'#e0a458':'#151b22'; x.strokeStyle=on?'#e0a458':'#2b3540'; x.lineWidth=1; x.fill(); x.stroke();
      x.fillStyle=on?'#141007':'#7b8795'; x.font=(on?'600 ':'')+'12px -apple-system,sans-serif';
      x.textAlign='center'; x.textBaseline='middle'; x.fillText(PC[pc],p.x,p.y);
    }
    x.textAlign='left'; x.textBaseline='alphabetic';
  });
  r.appendChild(el('div','note',`<p><b>Por que isto importa na prática:</b> a condução de vozes suave é o que faz uma progressão "estranha no papel" soar natural no ouvido. C → E♭ parece um salto brutal; via <code>P</code> depois <code>L</code> (C → Cm → A♭), cada passo move uma nota só. É o mecanismo que permite sair da tonalidade sem soar arbitrário — útil em qualquer música que queira atravessar territórios modais sem perder o fio.</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Toca <code>P L P L P L</code> a partir de C e para quando reconheceres o som. É o ciclo hexatônico — o som "cinematográfico" de trailer.</p>
  <p><b>2.</b> Toca C maior numa posição fixa e mexe <i>uma só nota</i> por vez para chegar a Am, depois F, depois Dm — sem mudar de posição/registo. Isso é condução de vozes na prática.</p>
  <p><b>3.</b> Reharmoniza 4 compassos de uma melodia conhecida usando só movimentos P/L/R a partir do acorde inicial. Restrição gera invenção.</p>`));
  }
};
