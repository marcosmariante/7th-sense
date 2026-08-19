import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'metrica',
  nav: '6 · Métrica e subdivisão',
  title: 'Compasso: pulso × divisão interna',
  sub: 'Onde 12/8 e 3/4 realmente se separam — e o que cada um faz com a frase.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Uma fórmula de compasso responde a duas perguntas independentes: <b>quantos pulsos por compasso</b> e <b>em quantas partes cada pulso se divide</b>. Divisão em 2 = compasso <i>simples</i>. Divisão em 3 = compasso <i>composto</i>, e é daí que vem o balanço embutido.</p>
  <ul>
   <li><b>3/4</b> — 3 pulsos, cada um dividido em 2 → <b>6</b> colcheias, agrupadas 2+2+2.</li>
   <li><b>6/8</b> — 2 pulsos, cada um dividido em 3 → <b>6</b> colcheias, agrupadas 3+3.</li>
   <li><b>12/8</b> — 4 pulsos, cada um dividido em 3 → <b>12</b> colcheias, agrupadas 3+3+3+3.</li>
  </ul>
  <p>Repara: 3/4 e 6/8 têm o <i>mesmo número de colcheias</i> e sentem-se completamente diferentes. A diferença não é quantidade, é <b>agrupamento</b>. Tocar os dois alternadamente é a hemiola — o motor rítmico de metade da música brasileira e de todo o folclore ibérico.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 320, 'Roda rítmica do compasso com os pulsos acentuados e um ponteiro a rodar.');
  const rw=el('div','row'); c.appendChild(rw);
  const rw2=el('div','row'); c.appendChild(rw2);
  const ro=el('div','readout'); c.appendChild(ro);
  const METERS={
    '3/4' :{sub:6, grp:[2,2,2],  d:'3 pulsos binários'},
    '6/8' :{sub:6, grp:[3,3],    d:'2 pulsos ternários'},
    '12/8':{sub:12,grp:[3,3,3,3],d:'4 pulsos ternários'},
    '4/4' :{sub:8, grp:[2,2,2,2],d:'4 pulsos binários'},
    '5/4' :{sub:10,grp:[2,2,2,2,2],d:'5 pulsos binários'},
    '7/8' :{sub:7, grp:[3,2,2],  d:'agrupamento irregular'}
  };
  let mk='12/8', bpm=76, playing=false, poly=false, startT=0;
  const bs=Object.keys(METERS).map(k=>btn(k,()=>{mk=k;upd();},k===mk?'on':''));
  bs.forEach(b=>rw.appendChild(b));
  const pb=btn('▶ tocar',()=>{ playing?stop():start(); },'pri'); rw.appendChild(pb);
  const polyb=btn('polirritmia 3:2',()=>{poly=!poly;polyb.classList.toggle('on',poly);}); rw.appendChild(polyb);
  rw2.appendChild(el('label','lb','andamento'));
  const sl=el('input'); sl.type='range'; sl.min=40; sl.max=160; sl.value=bpm; sl.style.width='180px';
  sl.oninput=()=>{bpm=+sl.value; ro2();}; rw2.appendChild(sl);
  const bl=el('span','tag',bpm+' bpm'); rw2.appendChild(bl);
  let timer=null;
  function beatDur(){ return 60/bpm; }
  function start(){
    stop(); playing=true; pb.textContent='■ parar'; pb.classList.add('on');
    const m=METERS[mk]; startT=now()+0.12;
    let bar=0;
    const schedule=()=>{
      const step=beatDur()/m.grp[0];
      const t0=startT+bar*m.sub*step;
      let i=0;
      m.grp.forEach((g,gi)=>{ for(let k=0;k<g;k++){ const t=t0+i*step;
        click(t,k===0); if(k===0) note(36+[0,7,5,7,5][gi%5],t,step*0.9,0.07,'sine'); i++; } });
      if(poly){ const barLen=m.sub*step; for(let k=0;k<2;k++) tone(880,t0+k*barLen/2,0.05,0.05,'sine'); }
      bar++;
    };
    schedule(); schedule();
    const m2=METERS[mk]; const barMs=m2.sub*(beatDur()/m2.grp[0])*1000;
    timer=setInterval(schedule,barMs); onCleanup(()=>clearInterval(timer));
  }
  function stop(){ playing=false; pb.textContent='▶ tocar'; pb.classList.remove('on'); if(timer)clearInterval(timer); stopAll(); }
  onCleanup(stop);
  function ro2(){ const m=METERS[mk]; bl.textContent=bpm+' bpm';
    ro.innerHTML=`<b>${mk}</b> — ${m.d} · agrupamento <b>${m.grp.join('+')}</b> · ${m.sub} subdivisões por compasso`; }
  function upd(){ bs.forEach(b=>b.classList.toggle('on',b.textContent===mk)); ro2(); if(playing) start(); }
  upd();
  loop(()=>{ const {w,h}=cv.fit(), x=cv.ctx; x.clearRect(0,0,w,h);
    const m=METERS[mk], cx=w/2, cy=h/2, R=Math.min(w,h)/2-34;
    const step=beatDur()/m.grp[0], barLen=m.sub*step;
    let phase=0;
    if(playing){ const e=(now()-startT); phase=((e%barLen)+barLen)%barLen/barLen; }
    x.strokeStyle='#1d242c'; x.lineWidth=1; x.beginPath(); x.arc(cx,cy,R,0,7); x.stroke();
    let idx=0;
    m.grp.forEach((g,gi)=>{ for(let k=0;k<g;k++){
      const a=idx/m.sub*Math.PI*2 - Math.PI/2;
      const px=cx+R*Math.cos(a), py=cy+R*Math.sin(a);
      const acc=(k===0);
      const cur = playing && Math.floor(phase*m.sub)===idx;
      x.beginPath(); x.arc(px,py,cur?11:(acc?8:4.5),0,7);
      x.fillStyle=cur?'#e0a458':(acc?'#5ec4b6':'#39434f'); x.fill();
      if(acc){ x.beginPath(); x.moveTo(cx,cy); x.lineTo(px,py); x.strokeStyle='#5ec4b622'; x.stroke(); }
      idx++; } });
    if(poly){ for(let k=0;k<2;k++){ const a=k/2*Math.PI*2-Math.PI/2;
      const px=cx+(R*0.58)*Math.cos(a), py=cy+(R*0.58)*Math.sin(a);
      x.beginPath(); x.arc(px,py,7,0,7); x.fillStyle='#b98be0'; x.fill(); }
      x.beginPath(); x.arc(cx,cy,R*0.58,0,7); x.strokeStyle='#b98be033'; x.stroke(); }
    if(playing){ const a=phase*Math.PI*2-Math.PI/2;
      x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+R*Math.cos(a),cy+R*Math.sin(a));
      x.strokeStyle='#e0a458'; x.lineWidth=1.5; x.stroke(); }
    x.fillStyle='#6c7787'; x.font='13px ui-monospace,monospace'; x.fillText(mk,16,26);
  });
  r.appendChild(el('div','note',`<p><b>Sobre "Send in the Clowns" e o 12/8:</b> o compasso ternário dá a cada pulso um balanço interno, mas não dita comprimento de frase nem velocidade harmônica — isso é escolha do compositor. O que o 12/8 <i>de facto</i> te dá é <b>12 subdivisões por compasso</b>, ou seja espaço para um gesto melódico longo caber dentro de um único compasso, sem trocar de acorde. Sondheim usa isso para a fala hesitante da personagem. Se quiseres o efeito oposto — urgência — o mesmo 12/8 aguenta troca de acorde a cada pulso.</p>`));
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Põe 12/8 a 60 bpm e conta em voz alta <i>um-dois-três, dois-dois-três, três-dois-três, quatro-dois-três</i>. Depois passa a sentir só os 4 pulsos. Quando conseguires sentir 4 e tocar 12, o compasso entrou.</p>
  <p><b>2.</b> Liga a polirritmia 3:2 e bate a mão esquerda nos pontos roxos, a direita nos verdes. 3 contra 2 é a porta de entrada para toda a rítmica afro-brasileira.</p>
  <p><b>3.</b> Alterna 6/8 e 3/4 a cada compasso, com a mesma nota. Isso é hemiola — grava-te e ouve. É a ferramenta rítmica mais barata e mais eficaz que existe.</p>`));
  }
};
