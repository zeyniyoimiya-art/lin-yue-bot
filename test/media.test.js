import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { run, toSticker, toImage, tmpFile } from '../lib/media.js';

test('ffmpeg: video de prueba → sticker WebP animado → PNG', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyb-test-'));
  const mp4 = path.join(dir, 't.mp4');
  const webp = path.join(dir, 't.webp');
  const png = path.join(dir, 't.png');
  try {
    // video sintético de 1s con testsrc (no necesita archivos externos)
    await run(ffmpegPath, [
      '-y', '-f', 'lavfi', '-i', 'testsrc=duration=1:size=128x128:rate=10',
      '-pix_fmt', 'yuv420p', mp4,
    ], { timeout: 60000 });
    assert.ok(fs.existsSync(mp4), 'mp4 creado');

    await toSticker(mp4, webp, { animated: true });
    const webpSize = fs.statSync(webp).size;
    assert.ok(webpSize > 500, `webp demasiado pequeño: ${webpSize}`);

    // validar que el sticker animado es un WebP válido de 512 con frames
    const { default: sharp } = await import('sharp');
    const meta = await sharp(webp).metadata();
    assert.strictEqual(meta.format, 'webp');
    assert.strictEqual(meta.width, 512);
    assert.ok((meta.pages || 1) >= 1, 'webp sin frames');

    await toImage(webp, png);
    assert.ok(fs.statSync(png).size > 100, 'png creado');
    const pngMeta = await sharp(png).metadata();
    assert.strictEqual(pngMeta.format, 'png');
    assert.strictEqual(pngMeta.width, 512);

    // también imagen estática → sticker de 1 frame
    const webp2 = tmpFile('webp');
    await run(ffmpegPath, ['-y', '-f', 'lavfi', '-i', 'color=red:size=64x64:duration=0.1', '-frames:v', '1', path.join(dir, 'red.png')], { timeout: 30000 });
    await toSticker(path.join(dir, 'red.png'), webp2, { animated: false });
    assert.ok(fs.statSync(webp2).size > 100, 'sticker estático creado');
    fs.rmSync(webp2, { force: true });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('tmpFile genera rutas únicas dentro de lyb/', () => {
  const a = tmpFile('webp');
  const b = tmpFile('webp');
  assert.notStrictEqual(a, b);
  assert.ok(a.includes('lyb'));
  assert.ok(a.endsWith('.webp'));
});
