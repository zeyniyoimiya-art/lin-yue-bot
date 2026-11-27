// test/sound.test.js — sound stickers (.s sound): PATH, ayuda y conversión real
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadCommands, find } from '../core/registry.js';
import { ensureFfmpegOnPath, tmpFile, run } from '../lib/media.js';
import ffmpegPath from 'ffmpeg-static';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'commands');
await loadCommands(DIR);

const s = find('s');
assert.ok(s, 'el comando .s debe existir');

function fakeCtx(msg, args = []) {
  const replies = [];
  return {
    msg,
    args,
    text: '',
    replies,
    jid: 'test@g.us',
    sock: {},
    reply: async (t) => { replies.push(t); return null; },
    react: async () => {},
  };
}

test('s: usage menciona sound sticker', () => {
  assert.match(s.usage, /sound/i);
  assert.match(s.desc, /sound/i);
});

test('s: sin media → ayuda menciona .s sound', async () => {
  const ctx = fakeCtx({ message: { conversation: 'hola' } }, []);
  await s.execute(ctx);
  const msg = ctx.replies.join('\n');
  assert.match(msg, /sound/);
  assert.match(msg, /video/i);
});

test('s sound con imagen (no video) → pide video y 5 s', async () => {
  const ctx = fakeCtx({ message: { imageMessage: {} } }, ['sound']);
  await s.execute(ctx);
  const msg = ctx.replies.join('\n');
  assert.match(msg, /video/i);
  assert.match(msg, /5/);
  assert.match(msg, /🔊/);
});

test('ensureFfmpegOnPath: ffmpeg y ffprobe resuelven por nombre', () => {
  ensureFfmpegOnPath();
  const a = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  const b = spawnSync('ffprobe', ['-version'], { encoding: 'utf8' });
  assert.strictEqual(a.status, 0, 'ffmpeg debe resolver por nombre tras ensureFfmpegOnPath');
  assert.strictEqual(b.status, 0, 'ffprobe debe resolver por nombre tras ensureFfmpegOnPath');
});

test('createSoundSticker: video+audio → WebP 512 + Ogg/Opus (integración real)', async () => {
  ensureFfmpegOnPath();
  const mp4 = tmpFile('mp4');
  try {
    // video de 1 s con audio sine 440 Hz
    await run(ffmpegPath, [
      '-y',
      '-f', 'lavfi', '-i', 'testsrc=duration=1:size=128x128:rate=10',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1',
      '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
      mp4,
    ]);

    const { createSoundSticker } = await import('wa-sound-sticker/media');
    const res = await createSoundSticker({
      filePath: mp4,
      useVideoAudio: true,
      fit: 'cover',
      maxDurationSec: 5,
      packName: 'Lin Yue Bot',
      publisher: 'Lin Yue Bot',
      emojis: ['🔊'],
    });

    // sticker visual
    assert.ok(res.webpBuffer?.length > 100, 'webpBuffer presente');
    assert.ok(res.webpBuffer.length <= 950_000, `webp ≤950KB (dio ${res.webpBuffer.length})`);
    assert.strictEqual(res.width, 512);
    assert.strictEqual(res.height, 512);

    // audio Ogg/Opus con magic OggS
    assert.ok(res.audioBuffer?.length > 100, 'audioBuffer presente');
    assert.ok(res.audioBuffer.length <= 950_000, 'audio ≤950KB');
    assert.strictEqual(res.audioBuffer.subarray(0, 4).toString('ascii'), 'OggS', 'audio debe ser Ogg');

    // metadata de enlace sticker↔audio
    assert.ok(res.soundSha256, 'sound-sha256 calculado (vincula sticker y audio)');
    assert.ok(res.audioSeconds > 0.2 && res.audioSeconds <= 5, `audioSeconds razonable (dio ${res.audioSeconds})`);
  } finally {
    fs.rmSync(mp4, { force: true });
  }
});
