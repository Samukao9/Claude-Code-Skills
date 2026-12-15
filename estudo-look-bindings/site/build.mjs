// Bundles src/ into one self-contained page: dist/index.html (CSS and JS inline).
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export async function buildHtml() {
  const js = await build({
    entryPoints: [`${root}src/app.js`], bundle: true, format: 'iife', minify: true, write: false,
    target: ['es2020'], legalComments: 'none', charset: 'utf8',
  });
  const css = await build({ entryPoints: [`${root}src/styles.css`], bundle: true, minify: true, write: false, charset: 'utf8' });
  const code = js.outputFiles[0].text.trim().replace(/<\/(script)/gi, '<\\/$1');
  if (code.includes('<!--')) throw new Error('The bundle contains "<!--", which would break the inline script.');
  const style = css.outputFiles[0].text.trim();
  const page = await readFile(`${root}src/index.html`, 'utf8');
  return page
    .replace('<!--CSS-->', () => `<style>${style}</style>`)
    .replace('<!--JS-->', () => `<script>{${code}}</script>`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = await buildHtml();
  await mkdir(`${root}dist`, { recursive: true });
  await writeFile(`${root}dist/index.html`, html);
  console.log(`dist/index.html: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
}
