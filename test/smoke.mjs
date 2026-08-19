/**
 * Teste de fumo do build: abre dist/7th-sense.html, percorre todos os módulos,
 * clica em todos os botões e falha se houver qualquer erro de JS.
 * Requer `npm run build` primeiro.
 */
import { chromium } from 'playwright';

const url = new URL('../dist/7th-sense.html', import.meta.url).href;
const exe = process.env.CHROMIUM_PATH;

let browser;
try {
  browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {});
} catch (e) {
  console.error('Não foi possível arrancar o Chromium.\n' +
    'Instala-o uma vez com:  npx playwright install chromium\n' +
    'Ou aponta para um binário existente com a variável CHROMIUM_PATH.\n');
  throw e;
}
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });

await page.goto(url);
await page.waitForTimeout(400);

const ids = await page.$$eval('#nav .navbtn', ns => ns.map(n => n.dataset.id));
console.log(`módulos: ${ids.length}`);

for (const id of ids) {
  await page.goto(url + '#' + id);
  await page.waitForTimeout(300);
  const title = await page.textContent('h2.mtitle');
  const botoes = await page.$$('#main .card button.b');
  for (const b of botoes) { try { await b.click({ timeout: 800 }); } catch {} }
  await page.waitForTimeout(300);
  console.log(`  ok  ${id.padEnd(14)} ${title}  (${botoes.length} botões)`);
}

// interação específica: arrastar a partícula do módulo da gravidade
await page.goto(url + '#gravidade');
await page.waitForTimeout(300);
const box = await (await page.$('#main canvas')).boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + 30);
await page.mouse.down();
await page.mouse.move(box.x + box.width - 40, box.y + box.height / 2, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(600);
console.log('  ok  arrasto da partícula');

// idioma: trocar para EN e para pt-BR e confirmar que a interface acompanha
await page.goto(url + '#modos');
await page.waitForTimeout(300);
await page.selectOption('#lang', 'en');
await page.waitForTimeout(400);
const navEn = await page.textContent('#nav .navbtn:nth-child(2)');
if (!/Frequency/.test(navEn)) errs.push('i18n: navegação não passou a inglês: ' + navEn);
await page.selectOption('#lang', 'pt-BR');
await page.waitForTimeout(400);
const corpoBr = await page.textContent('#main');
if (/ecrã|telemóvel/.test(corpoBr)) errs.push('i18n: adaptação pt-BR não aplicada');
await page.selectOption('#lang', 'pt-PT');
await page.waitForTimeout(300);
console.log('  ok  troca de idioma');

// permalink com estado
await page.goto(url + '#caminhos?de=60&para=64&modo=3&ac=1&rota=5');
await page.waitForTimeout(500);
const leitura = await page.textContent('#main .readout');
if (!leitura) errs.push('permalink: módulo não restaurou estado');
console.log('  ok  permalink com estado');

// exportação de PNG e canvas com descrição acessível
for (const id of ids) {
  await page.goto(url + '#' + id);
  await page.waitForTimeout(200);
  const maus = await page.$$eval('#main canvas', ns => ns
    .map(n => n.getAttribute('aria-label') || '')
    .filter(l => !l || l === 'figura interativa'));
  if (maus.length) errs.push(`acessibilidade: ${id} tem ${maus.length} canvas sem descrição própria`);
}
console.log('  ok  descrição acessível de todos os canvas');

await browser.close();
if (errs.length) { console.error('\nERROS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('\nsem erros de runtime');
