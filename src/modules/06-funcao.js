import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'funcao',
  nav: '9 · Harmonia funcional',
  title: 'Tensão, resolução e engano',
  sub: 'As três funções, e os truques que adiam a chegada.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Na tonalidade, cada acorde faz uma de três coisas: <b>repousa</b> (tônica: I, vi, iii), <b>afasta-se</b> (subdominante: IV, ii) ou <b>puxa de volta</b> (dominante: V, vii°). Uma progressão é uma narrativa dessas três funções — e a arte está em <i>quanto tempo</i> adias o retorno.</p>
  <p>Toda a expressividade harmônica de uma balada como "Send in the Clowns" vem de dois recursos: <b>dominantes secundárias</b> (transformar um acorde qualquer em V do acorde seguinte, criando micro-resoluções em cadeia) e <b>cadências enganadoras</b> (preparar a chegada e desviar). Ouve as progressões abaixo lado a lado.</p>`));
  const c=el('div','card'); r.appendChild(c);
  const cv=canvas(c, 320, 'Ciclo de quintas com a progressão selecionada marcada e ligada por uma trilha.');
  const rw=el('div','row'); c.appendChild(rw);
  const ro=el('div','readout'); c.appendChild(ro);
  const CIRC=[0,7,2,9,4,11,6,1,8,3,10,5]; // ciclo de quintas
  const PROG={
   'autêntica (V–I)':{ch:[[2,'m7'],[7,'dom7'],[0,'maj7']],lbl:['Dm7','G7','Cmaj7'],
     d:'ii–V–I. O trítono de G7 (Si–Fá) resolve por movimento contrário para Dó–Mi. Máxima estabilidade.'},
   'enganadora (V–vi)':{ch:[[2,'m7'],[7,'dom7'],[9,'m7']],lbl:['Dm7','G7','Am7'],
     d:'Tudo prepara Dó; chega Lám. Duas das três notas são as mesmas — a surpresa é barata e enorme. É a cadência da frustração adiada.'},
   'plagal (IV–I)':{ch:[[5,'maj7'],[0,'maj7']],lbl:['Fmaj7','Cmaj7'],
     d:'Sem trítono, sem sensível: chega mas não puxa. Soa a conclusão suave, "amém".'},
   'dominante secundária (V/ii)':{ch:[[0,'maj7'],[9,'dom7'],[2,'m7'],[7,'dom7'],[0,'maj7']],lbl:['Cmaj7','A7','Dm7','G7','Cmaj7'],
     d:'A7 não pertence a Dó maior — existe só para tornar Dm7 um destino. Cada acorde vira tônica local por um instante.'},
   'cadeia de ii–V':{ch:[[0,'maj7'],[4,'m7b5'],[9,'dom7'],[2,'m7'],[7,'dom7'],[0,'maj7']],lbl:['Cmaj7','Em7♭5','A7','Dm7','G7','Cmaj7'],
     d:'ii–V de Ré menor seguido do ii–V de Dó. É assim que padrões de jazz e baladas de teatro andam: por dominós de dominantes.'},
   'subst. de trítono':{ch:[[2,'m7'],[1,'dom7'],[0,'maj7']],lbl:['Dm7','D♭7','Cmaj7'],
     d:'D♭7 tem o mesmo trítono de G7 (Fá–Si/Dó♭). Resolve igual, mas o baixo desce cromaticamente. Mesma função, outra cor.'},
   'empréstimo modal (iv)':{ch:[[0,'maj7'],[5,'m7'],[0,'maj7']],lbl:['Cmaj7','Fm7','Cmaj7'],
     d:'Fm vem de Dó menor. O Lá♭ escurece tudo por um compasso sem sair da tonalidade. O truque mais usado em MPB e em Beatles.'}
  };
  let key=Object.keys(PROG)[0], step=-1, trail=[];
  const pbs=Object.keys(PROG).map(k=>btn(k,()=>{key=k;upd();playProg();},k===key?'on':''));
  pbs.forEach(b=>rw.appendChild(b));
  function voice(root,type){ const s=CH[type]; const ns=s.map((i,ix)=>60+((root+i)%12)+(ix>2?0:0)); return [48+root].concat(ns); }
  function upd(){ pbs.forEach(b=>b.classList.toggle('on',b.textContent===key));
    const P=PROG[key]; ro.innerHTML=`<b>${P.lbl.join('  →  ')}</b><br><span style="color:var(--dim)">${P.d}</span>`; }
  let seqTimer=null;
  function playProg(){ stopAll(); if(seqTimer)clearInterval(seqTimer);
    const P=PROG[key]; trail=[]; step=-1; let i=0; const t=now()+0.05;
    P.ch.forEach((ch,ix)=>{ chord(voice(ch[0],ch[1]),t+ix*1.0,1.25,0.085); });
    seqTimer=setInterval(()=>{ step=i; trail.push(P.ch[i][0]); i++; if(i>P.ch.length){clearInterval(seqTimer);step=-1;} },1000);
    step=0; trail.push(P.ch[0][0]); i=1;
    onCleanup(()=>clearInterval(seqTimer));
  }
  rw.appendChild(btn('▶ tocar',()=>playProg(),'pri'));
  upd();
  loop(()=>{ const {w,h}=cv.fit(), x=cv.ctx; x.clearRect(0,0,w,h);
    const cx=w/2, cy=h/2, R=Math.min(w,h)/2-32;
    const pos=i=>({x:cx+R*Math.sin(i*Math.PI/6),y:cy-R*Math.cos(i*Math.PI/6)});
    x.strokeStyle='#1d242c'; x.beginPath(); x.arc(cx,cy,R,0,7); x.stroke();
    if(trail.length>1){ x.beginPath();
      trail.forEach((pc,i)=>{const q=pos(CIRC.indexOf(pc)); i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y);});
      x.strokeStyle='#e0a45899'; x.lineWidth=2; x.stroke(); }
    const P=PROG[key];
    CIRC.forEach((pc,i)=>{ const q=pos(i);
      const inProg=P.ch.some(ch=>ch[0]===pc);
      const cur=step>=0&&P.ch[step]&&P.ch[step][0]===pc;
      x.beginPath(); x.arc(q.x,q.y,cur?15:(inProg?11:7),0,7);
      x.fillStyle=cur?'#e0a458':(inProg?'#22303a':'#161c23');
      x.strokeStyle=cur?'#e0a458':(inProg?'#5ec4b6':'#2b3540'); x.lineWidth=1; x.fill(); x.stroke();
      x.fillStyle=cur?'#141007':(inProg?'#cfd7e2':'#5b6674');
      x.font='12px -apple-system,sans-serif'; x.textAlign='center'; x.textBaseline='middle';
      x.fillText(PC[pc],q.x,q.y); });
    x.textAlign='left'; x.textBaseline='alphabetic';
    x.fillStyle='#6c7787'; x.font='11px ui-monospace,monospace'; x.fillText('ciclo de quintas',14,22);
  });
  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Toca a autêntica e a enganadora dez vezes alternando, sem olhar. Aprende a <i>prever</i> o desvio. Depois usa-o numa peça onde o ouvinte já espera o fim.</p>
  <p><b>2.</b> Pega uma progressão simples (ex.: C–Am–F–G) e insere uma dominante secundária antes de cada acorde: C–E7–Am–A7–Dm... Ouve quanto movimento aparece de graça.</p>
  <p><b>3.</b> Exercício de composição, prazo de 2 dias: escreve 8 compassos onde a tônica só aparece <b>no último compasso</b>. Tudo antes disso adia. É o exercício que mais desenvolve senso harmônico.</p>`));
  }
};
