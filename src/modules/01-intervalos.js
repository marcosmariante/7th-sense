import {el,btn,canvas,loop,onCleanup} from '../core/dom.js';
import {note,chord,click,tone,now,stopAll,mtof} from '../core/audio.js';
import {PC,PC_BR,IVL,RATIO,MODES,CH,CH_LBL} from '../core/theory.js';
import {drawWheel,arp} from '../core/viz.js';

export default {
  id: 'ivl',
  nav: '1 · Frequência e intervalo',
  title: 'Frequência, intervalo e a série harmônica',
  sub: 'Por que certos pares de notas soam estáveis: a geometria da razão.',
  build(r) {
  r.appendChild(el('div','',`
  <p>Uma nota não é um ponto, é uma <b>pilha</b>: a fundamental mais uma série de parciais em múltiplos inteiros (1×, 2×, 3×, 4×…). Essa série é o material bruto de toda a harmonia ocidental — a 8ª, a 5ª e a 3ª maior aparecem nela nos primeiros parciais, nesta ordem, e é por isso que aparecem nessa ordem também na história da música.</p>
  <p>Dois sons soam <b>consonantes</b> quando a razão entre suas frequências é simples (2:1, 3:2, 5:4). Simples significa: os ciclos das duas ondas se realinham depressa. A figura de Lissajous abaixo é literalmente esse realinhamento desenhado — razão simples, figura fechada e estável; razão complexa, emaranhado.</p>`));

  const c1=el('div','card'); r.appendChild(c1);
  c1.appendChild(el('h3',null,'A figura do intervalo'));
  const lj=canvas(c1, 300, 'Figura de Lissajous do intervalo selecionado: razões simples fecham numa curva estável.');
  const ro1=el('div','readout'); 
  const row1=el('div','row'); c1.appendChild(row1); c1.appendChild(ro1);
  let sel=7;
  const mkI=(i)=>btn(IVL[i],()=>{sel=i; upd(); play();},i===sel?'on':'');
  let ibs=[];
  function rebuild(){ row1.innerHTML=''; ibs=[]; for(let i=0;i<=12;i++){const b=mkI(i); ibs.push(b); row1.appendChild(b);} }
  function upd(){ ibs.forEach((b,i)=>b.classList.toggle('on',i===sel));
    ro1.innerHTML=`<b>${IVL[sel]}</b> · ${sel} semitons · razão justa <b>${RATIO[sel]}</b> · C4 + ${PC[(0+sel)%12]}${sel===12?'5':'4'}`; }
  function play(){ stopAll(); const t=now()+0.05; note(60,t,1.6,0.12); note(60+sel,t,1.6,0.12); }
  rebuild(); upd();
  row1.appendChild(btn('▶ ouvir','',''));
  row1.lastChild.onclick=play;
  loop((t)=>{
    const {w,h}=lj.fit(), x=lj.ctx; x.clearRect(0,0,w,h);
    const p=RATIO[sel].split(':').map(Number), a=p[0], b=p[1];
    const cx=w/2, cy=h/2, R=Math.min(w,h)/2-24;
    x.strokeStyle='#242c36'; x.lineWidth=1; x.beginPath(); x.arc(cx,cy,R,0,7); x.stroke();
    const ph=t*0.35;
    x.beginPath();
    const N=1400, cyc=2*Math.PI;
    for(let i=0;i<=N;i++){ const u=i/N*cyc;
      const px=cx+R*Math.sin(b*u+ph), py=cy-R*Math.sin(a*u);
      i?x.lineTo(px,py):x.moveTo(px,py); }
    const g=x.createLinearGradient(cx-R,cy-R,cx+R,cy+R);
    g.addColorStop(0,'#5ec4b6'); g.addColorStop(1,'#e0a458');
    x.strokeStyle=g; x.lineWidth=1.6; x.globalAlpha=.92; x.stroke(); x.globalAlpha=1;
    x.fillStyle='#8e9aab'; x.font='12px ui-monospace,monospace';
    x.fillText(RATIO[sel],14,22);
  });
  c1.appendChild(el('p','readout','Razões pequenas (2:1, 3:2, 4:3) fecham em poucas voltas. O trítono (45:32) quase não fecha — é literalmente uma figura complicada.'));

  const c2=el('div','card'); r.appendChild(c2);
  c2.appendChild(el('h3',null,'A série harmônica de Dó'));
  const hs=canvas(c2, 220, 'Barras da série harmónica de Dó, dos parciais 1 a 16, com a nota aproximada de cada um.'); const ro2=el('div','readout','Clica numa barra para ouvir o parcial.'); c2.appendChild(ro2);
  const HN=16, root=36;
  const partialSemis = n => 12*Math.log2(n);
  function drawHS(hi){ const {w,h}=hs.fit(), x=hs.ctx; x.clearRect(0,0,w,h);
    const pad=28, bw=(w-pad*2)/HN;
    for(let n=1;n<=HN;n++){
      const s=partialSemis(n), pc=Math.round(s)%12;
      const hgt=(h-46)*(0.28+0.72*Math.min(1,Math.log2(n)/4));
      const px=pad+(n-1)*bw+2, py=h-26-hgt;
      const isNew=[1,2,3,5,7,9,11,13].indexOf(n)>=0;
      x.fillStyle = (hi===n)?'#e0a458':(isNew?'#5ec4b6':'#39434f');
      x.fillRect(px,py,bw-4,hgt);
      x.fillStyle='#8e9aab'; x.font='10px ui-monospace,monospace'; x.textAlign='center';
      x.fillText(n,px+(bw-4)/2,h-12);
      x.fillStyle=(hi===n)?'#e6eaf0':'#6c7787';
      x.fillText(PC[(root+Math.round(s))%12],px+(bw-4)/2,py-6);
    }
    x.textAlign='left';
  }
  hs.c.style.cursor='pointer';
  hs.c.onclick=(e)=>{ const r0=hs.c.getBoundingClientRect(); const pad=28, bw=(r0.width-pad*2)/HN;
    const n=Math.max(1,Math.min(HN,Math.floor((e.clientX-r0.left-pad)/bw)+1));
    stopAll(); tone(mtof(root)*n,now()+0.02,1.4,0.14,'sine');
    const cents=Math.round((partialSemis(n)-Math.round(partialSemis(n)))*100);
    ro2.innerHTML=`parcial <b>${n}</b> · ${(mtof(root)*n).toFixed(1)} Hz · ≈ <b>${PC[(root+Math.round(partialSemis(n)))%12]}</b> · desvio do temperamento igual: <b>${cents>0?'+':''}${cents} cents</b>`;
    drawHS(n); };
  loop(()=>drawHS(-1));
  c2.appendChild(el('p','readout','Parciais 7, 11 e 13 (em verde) não existem no piano: o 7º está 31 cents <i>abaixo</i> do Si♭ temperado, e o 11º cai exatamente a meio caminho entre Fá e Fá♯ (+51 cents acima do Fá). É daí que vem a "sétima do blues" e o som lídio-dominante — sons que o temperamento igual só aproxima.'));

  r.appendChild(el('div','train',`<h4>Treino</h4>
  <p><b>1.</b> Escolhe 3 intervalos e canta-os a partir da mesma nota, sem tocar. Depois confere no botão. Erro maior que meio tom = repete.</p>
  <p><b>2.</b> Toca a 5ª justa e o trítono alternadamente 10×, de olhos fechados na figura. O objetivo não é nomear — é sentir a diferença de <i>tensão física</i>.</p>
  <p><b>3.</b> Composicional: escreve uma frase de 4 notas usando só os parciais 8, 9, 10, 11, 12 e 14 (Dó, Ré, Mi, Fá♯, Sol, Si♭) — o esqueleto da escala lídia-dominante, tirado direto da série. Ouve como ela não pede resolução do mesmo jeito que a maior.</p>`));
  }
};
