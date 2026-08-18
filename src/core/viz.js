/**
 * 7th Sense — primitivas de desenho e de audição partilhadas entre módulos.
 * Separado de theory.js porque toca no canvas e no áudio (theory.js tem de correr em Node).
 */
import { note } from './audio.js';
import { PC } from './theory.js';

export function drawWheel(x,w,h,pcs,root,opts){
  opts=opts||{};
  const cx=w/2, cy=h/2, R=Math.min(w,h)/2-30;
  const pos=i=>({x:cx+R*Math.sin(i*Math.PI/6), y:cy-R*Math.cos(i*Math.PI/6)});
  x.clearRect(0,0,w,h);
  x.strokeStyle='#1d242c'; x.lineWidth=1; x.beginPath(); x.arc(cx,cy,R,0,7); x.stroke();
  if(pcs.length>1){
    x.beginPath();
    pcs.forEach((p,i)=>{const q=pos(p); i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y);});
    x.closePath();
    x.fillStyle=opts.fill||'rgba(94,196,182,.13)'; x.fill();
    x.strokeStyle=opts.stroke||'#5ec4b6'; x.lineWidth=1.8; x.stroke();
  }
  for(let i=0;i<12;i++){
    const q=pos(i), on=pcs.indexOf(i)>=0, isRoot=(i===root);
    x.beginPath(); x.arc(q.x,q.y,isRoot?9:(on?7:4),0,7);
    x.fillStyle=isRoot?'#e0a458':(on?(opts.stroke||'#5ec4b6'):'#2c3540'); x.fill();
    x.font=(on?'600 ':'')+'12px -apple-system,sans-serif'; x.textAlign='center'; x.textBaseline='middle';
    x.fillStyle=on?'#e6eaf0':'#5b6674';
    const lq={x:cx+(R+18)*Math.sin(i*Math.PI/6), y:cy-(R+18)*Math.cos(i*Math.PI/6)};
    x.fillText(PC[i],lq.x,lq.y);
  }
  x.textAlign='left'; x.textBaseline='alphabetic';
}
export function arp(pcs,root,t0,step,oct){
  oct=oct||60; let t=t0;
  const asc=pcs.slice().map(p=>((p-root)%12+12)%12).sort((a,b)=>a-b);
  asc.forEach(s=>{ note(oct+root+s,t,step*1.6,0.13); t+=step; });
  note(oct+root+12,t,step*2.2,0.13);
  return t;
}
