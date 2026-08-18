/**
 * Teste de fumo do build: abre dist/7th-sense.html, percorre todos os módulos,
 * clica em todos os botões e falha se houver qualquer erro de JS.
 * Requer `npm run build` primeiro.
 */
import { chromium } from 'playwright';

const url = 'file://' + new URL('../dist/7th-sense.html', import.meta.url).pathname;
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

await browser.close();
if (errs.length) { console.error('\nERROS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('\nsem erros de runtime');
