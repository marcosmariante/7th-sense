/**
 * Build: agrupa src/main.js e inlina CSS + JS num único ficheiro HTML autocontido
 * em dist/7th-sense.html — o formato que funciona como artifact e que se pode
 * abrir por duplo clique, sem servidor.
 */
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// fileURLToPath (e não .pathname) — em Windows, .pathname devolve "/C:/..." e quebra o fs.
const root = new URL('..', import.meta.url);
const p = f => fileURLToPath(new URL(f, root));

const out = await build({
  entryPoints: [p('src/main.js')],
  bundle: true, format: 'iife', target: 'es2020',
  minify: process.env.MINIFY !== '0',
  write: false, charset: 'utf8'
});
const js = out.outputFiles[0].text;
const css = await readFile(p('src/styles.css'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="description" content="Visualizador e escutador de conceitos de composicao musical.">
<title>7th Sense — visualizador de composição</title>
<style>
${css}
</style>
</head>
<body>
<div id="wrap">
  <aside id="side" aria-label="módulos">
    <div id="brand"><h1>7th Sense</h1><p>composição em formas e som</p></div>
    <nav id="nav" aria-label="lista de módulos"></nav>
  </aside>
  <main id="main"></main>
</div>
<script>
${js}
</script>
</body>
</html>
`;

await mkdir(p('dist'), { recursive: true });
await writeFile(p('dist/7th-sense.html'), html, 'utf8');
console.log(`dist/7th-sense.html — ${(html.length / 1024).toFixed(1)} kB`);
