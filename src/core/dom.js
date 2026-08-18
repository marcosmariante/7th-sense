import { stopAll } from './audio.js';

/**
 * 7th Sense — utilitários de DOM, canvas e ciclo de vida dos módulos.
 */


export const el=(t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
export function btn(label,fn,cls){const b=el('button','b '+(cls||''),label); b.onclick=fn; return b;}
let CLEANUP=[];
export function onCleanup(f){CLEANUP.push(f);}
export function runCleanup(){CLEANUP.forEach(f=>{try{f()}catch(e){}}); CLEANUP=[]; stopAll();}
export function canvas(parent,h){
  const c=el('canvas','cv'); c.style.height=h+'px'; parent.appendChild(c);
  const ctx=c.getContext('2d'); let W=0,H=h;
  function fit(){ const r=c.getBoundingClientRect(); const d=window.devicePixelRatio||1;
    if(Math.round(r.width)!==W){ W=Math.round(r.width); c.width=W*d; c.height=h*d; ctx.setTransform(d,0,0,d,0,0);} return {w:W||r.width||600,h:H}; }
  return {c,ctx,fit};
}
export function loop(draw){
  let id=null, t0=performance.now();
  const step=()=>{ draw((performance.now()-t0)/1000); id=requestAnimationFrame(step); };
  id=requestAnimationFrame(step); onCleanup(()=>cancelAnimationFrame(id));
}