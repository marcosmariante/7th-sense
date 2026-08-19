import { el, btn, canvas, loop, onCleanup } from '../core/dom.js';
import { click, scheduler, stopAll, now } from '../core/audio.js';

/**
 * Harmonógrafo rítmico.
 *
 * Um harmonógrafo é um par de pêndulos acoplados que desenha a razão entre as suas
 * frequências. Alimentado com as razões de uma fórmula de compasso (pulsos : subdivisões :
 * agrupamento), cada métrica ganha uma assinatura visual: razões inteiras fecham a figura,
 * a desafinação abre-a em rosáceas.
 */

const METERS = {
  '3/4':  { pulses: 3, subs: 6,  grp: [2, 2, 2],       d: '3 pulsos binários' },
  '6/8':  { pulses: 2, subs: 6,  grp: [3, 3],          d: '2 pulsos ternários' },
  '12/8': { pulses: 4, subs: 12, grp: [3, 3, 3, 3],    d: '4 pulsos ternários' },
  '4/4':  { pulses: 4, subs: 8,  grp: [2, 2, 2, 2],    d: '4 pulsos binários' },
  '5/4':  { pulses: 5, subs: 10, grp: [2, 2, 2, 2, 2], d: '5 pulsos binários' },
  '7/8':  { pulses: 3, subs: 7,  grp: [3, 2, 2],       d: 'agrupamento irregular' },
  '3:2':  { pulses: 3, subs: 2,  grp: [1, 1, 1],       d: 'polirritmia pura' }
};

export default {
  id: 'harmonografo',
  nav: '7 · Harmonógrafo',
  title: 'O harmonógrafo do compasso',
  sub: 'Cada métrica tem uma assinatura visual — e ela é literalmente a razão entre os pulsos.',
  build(r) {
    r.appendChild(el('div', '', `
    <p>Um harmonógrafo é um par de pêndulos acoplados a uma caneta. A figura que desenha depende
    só de uma coisa: a <b>razão entre as frequências</b> dos pêndulos. É o mesmo princípio da
    figura de Lissajous do módulo 1, agora com amortecimento — o que faz a curva espiralar para
    dentro em vez de repetir-se.</p>
    <p>Aqui os pêndulos são alimentados pela fórmula de compasso: um oscila à velocidade dos
    <b>pulsos</b>, outro à das <b>subdivisões</b>, um terceiro à do <b>agrupamento</b>. Razões
    inteiras fecham a figura; a desafinação abre-a em rosáceas, que é exatamente o que o ouvido
    percebe como "quase junto mas não bem".</p>`));

    const c = el('div', 'card'); r.appendChild(c);
    const cv = canvas(c, 460, 'Curva de harmonógrafo gerada pela razão entre pulsos e subdivisões do compasso.');
    const rw = el('div', 'row'); c.appendChild(rw);
    const rw2 = el('div', 'row'); c.appendChild(rw2);
    const ro = el('div', 'readout'); c.appendChild(ro);

    let mk = '12/8', detune = 0.012, decay = 0.16, bpm = 84, drawT = 0, sched = null;

    const bs = Object.keys(METERS).map(k => btn(k, () => { mk = k; drawT = 0; upd(); }, k === mk ? 'on' : ''));
    bs.forEach(b => rw.appendChild(b));

    const playBtn = btn('▶ ouvir o compasso', () => {
      if (sched && sched.running) { sched.stop(); stopAll(); playBtn.textContent = '▶ ouvir o compasso'; playBtn.classList.remove('on'); return; }
      const m = METERS[mk];
      const flat = [];
      m.grp.forEach(g => { for (let k = 0; k < g; k++) flat.push(k === 0); });
      sched = scheduler(() => (60 / bpm) / m.grp[0], (t, step) => click(t, flat[step % flat.length]));
      sched.start();
      playBtn.textContent = '■ parar'; playBtn.classList.add('on');
    }, 'pri');
    rw.appendChild(playBtn);
    rw.appendChild(btn('redesenhar', () => { drawT = 0; }));
    onCleanup(() => { if (sched) sched.stop(); });

    const mkSlider = (label, min, max, val, stepv, fn) => {
      rw2.appendChild(el('label', 'lb', label));
      const s = el('input'); s.type = 'range'; s.min = min; s.max = max; s.value = val; s.step = stepv;
      s.style.width = '130px'; s.oninput = () => { fn(+s.value); drawT = 0; upd(); };
      rw2.appendChild(s); return s;
    };
    mkSlider('desafinação', 0, 0.12, 0.012, 0.002, v => detune = v);
    mkSlider('amortecimento', 0.02, 0.5, 0.16, 0.01, v => decay = v);
    mkSlider('andamento', 50, 150, 84, 1, v => bpm = v);

    rw2.appendChild(btn('⤓ PNG', () => {
      const a = document.createElement('a');
      a.download = `harmonografo-${mk.replace('/', '-')}.png`;
      a.href = cv.c.toDataURL('image/png'); a.click();
    }));

    function upd() {
      bs.forEach(b => b.classList.toggle('on', b.textContent === mk));
      const m = METERS[mk];
      const g = m.grp.reduce((a, b) => a + b, 0) === m.subs ? m.grp.join('+') : m.grp.join('+');
      ro.innerHTML = `<b>${mk}</b> — ${m.d} · razão dos pêndulos <b>${m.pulses}:${m.subs}</b>` +
        ` · agrupamento ${g} · desafinação <b>${detune.toFixed(3)}</b> · ${bpm} bpm`;
    }
    upd();

    loop(dt => {
      const { w, h } = cv.fit(), g = cv.ctx;
      const m = METERS[mk];
      drawT += 0.016;
      const T = Math.min(drawT * 2.2, 26);        // desenho progressivo
      g.clearRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2, A = Math.min(w, h) * 0.40;
      const f1 = m.pulses, f2 = m.subs;
      const tMax = 7 / f1;                       // ~7 voltas do pêndulo mais lento
      const k = decay / tMax * 4;

      /**
       * Harmonógrafo clássico: dois pêndulos por eixo, ligeiramente desafinados entre si.
       * A razão f1:f2 (pulsos : subdivisões) determina a figura; a desafinação abre-a em rosácea.
       */
      const P = (t) => {
        const e = Math.exp(-k * t);
        const x = A * 0.60 * e * Math.sin(2 * Math.PI * f1 * t)
                + A * 0.40 * e * Math.sin(2 * Math.PI * f1 * (1 + detune) * t + 2.2);
        const y = A * 0.60 * e * Math.sin(2 * Math.PI * f2 * t + Math.PI / 2)
                + A * 0.40 * e * Math.sin(2 * Math.PI * f2 * (1 - detune) * t + 1.1);
        return { x: cx + x, y: cy + y };
      };

      const STEPS = 4200;
      const prog = Math.min(1, drawT / 3.2);      // desenho progressivo em ~3 s
      g.lineWidth = 1.15; g.lineCap = 'round'; g.lineJoin = 'round';
      let prev = P(0);
      const upto = Math.max(2, Math.floor(STEPS * prog));
      for (let i = 1; i <= upto; i++) {
        const t = i / STEPS * tMax;
        const pnt = P(t);
        const u = i / STEPS;
        const hue = 168 + u * 66;                  // verde-azulado -> violeta
        g.strokeStyle = `hsla(${hue},54%,${64 - u * 16}%,${0.20 + (1 - u) * 0.42})`;
        g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(pnt.x, pnt.y); g.stroke();
        prev = pnt;
      }
      if (prog < 1) {
        const glow = g.createRadialGradient(prev.x, prev.y, 0, prev.x, prev.y, 20);
        glow.addColorStop(0, 'rgba(224,164,88,.85)'); glow.addColorStop(1, 'rgba(224,164,88,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(prev.x, prev.y, 20, 0, 7); g.fill();
      }
      g.fillStyle = '#6c7787'; g.font = '12px ui-monospace,monospace';
      g.fillText(`${mk}   ${f1}:${f2}`, 16, 26);
    });

    r.appendChild(el('div', 'note', `<p><b>Como ler a figura:</b> quanto mais simples a razão, mais depressa a curva
    se fecha sobre si — é a mesma "consonância" do módulo 1, agora aplicada ao tempo em vez da altura. O 7/8 nunca
    fecha bem, e é por isso que soa a impulso permanente. Sobe a desafinação um pouco e vês a figura abrir em rosácea:
    é o desenho do <i>swing</i>, do arrastar humano que nenhum metrónomo tem.</p>`));

    r.appendChild(el('div', 'train', `<h4>Treino</h4>
    <p><b>1.</b> Põe 12/8 e 6/8 alternadamente com o som ligado, de olhos na figura. Aprende a associar
    o desenho ao balanço antes de o saber nomear.</p>
    <p><b>2.</b> Sobe a desafinação até 0.04 e toca por cima do metrónomo. Estás a ouvir a diferença entre
    tempo de máquina e tempo tocado.</p>
    <p><b>3.</b> Exporta a figura do compasso da peça em que estás a trabalhar e usa-a como capa de esboço.
    Serve para nada tecnicamente — e para muito enquanto hábito de associar forma a som.</p>`));
  }
};
