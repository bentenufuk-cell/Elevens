// Kullanım: node kare.mjs 0.5 2.0 ...   -> kareler/t_<s>.png
//           node kare.mjs --video 30     -> cikti/goruntu.mp4 (sessiz)
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import path from 'path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('file://' + path.join(dir, 'index.html'));
await page.evaluate(() => window.ready);

const grab = async t => {
  const b64 = await page.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);
  return Buffer.from(b64, 'base64');
};

if (args[0] === '--video') {
  const fps = Number(args[1] || 30), dur = Number(args[2] || 34.6);
  const n = Math.round(fps * dur);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', path.join(dir, 'cikti/goruntu.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    const buf = await grab(i / fps);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`kare ${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
} else {
  const fs = await import('fs');
  for (const a of args) fs.writeFileSync(path.join(dir, `kareler/t_${a}.png`), await grab(Number(a)));
}
if (errs.length) console.log('HATALAR:', errs.slice(0, 5));
await browser.close();
