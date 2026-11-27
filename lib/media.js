// lib/media.js — ffmpeg + descarga de media de WhatsApp
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { downloadContentFromMessage } from 'baileys';

// ffprobe-static es OPCIONAL: si no está instalado (npm install desactualizado),
// los sound stickers hacen fallback a sticker normal en vez de romper todo sticker.js
let ffprobeDir = '';
try {
  const fp = await import('ffprobe-static');
  const p = fp.default?.path || fp.path;
  if (p) ffprobeDir = path.dirname(p);
} catch { /* sin ffprobe: solo se inyecta ffmpeg en el PATH */ }

// wa-sound-sticker invoca "ffmpeg"/"ffprobe" por nombre → los ponemos en el PATH
export function ensureFfmpegOnPath() {
  const dirs = [path.dirname(ffmpegPath), ffprobeDir]
    .filter((d) => d && fs.existsSync(d));
  const parts = String(process.env.PATH || '').split(path.delimiter).filter(Boolean);
  process.env.PATH = [...new Set([...dirs, ...parts])].join(path.delimiter);
}

export function tmpFile(ext) {
  const dir = path.join(os.tmpdir(), 'lyb');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
}

export function run(bin, args, { timeout = 120000 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { windowsHide: true });
    let out = '', err = '';
    const timer = setTimeout(() => { try { p.kill(); } catch {} reject(new Error('ffmpeg timeout')); }, timeout);
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', e => { clearTimeout(timer); reject(e); });
    p.on('close', code => {
      clearTimeout(timer);
      code === 0 ? resolve(out) : reject(new Error(err.split('\n').filter(Boolean).slice(-3).join(' | ') || `exit ${code}`));
    });
  });
}

export function quotedMessage(msg) {
  const m = msg?.message || {};
  const ctx = m.extendedTextMessage?.contextInfo
    || m.imageMessage?.contextInfo
    || m.videoMessage?.contextInfo
    || m.stickerMessage?.contextInfo
    || m.audioMessage?.contextInfo;
  return ctx?.quotedMessage || null;
}

/** Descarga la media del mensaje (o del citado) a un archivo. Devuelve { type, path } o null. */
export async function mediaToFile(msg, outPath) {
  const source = quotedMessage(msg) || msg?.message;
  if (!source) return null;
  const map = [
    ['imageMessage', 'image'],
    ['videoMessage', 'video'],
    ['stickerMessage', 'sticker'],
    ['audioMessage', 'audio'],
    ['documentMessage', 'document'],
  ];
  for (const [key, kind] of map) {
    if (!source[key]) continue;
    const stream = await downloadContentFromMessage(source[key], kind);
    const ws = fs.createWriteStream(outPath);
    for await (const chunk of stream) ws.write(chunk);
    await new Promise(r => ws.end(r));
    return { type: kind, path: outPath, meta: source[key] };
  }
  return null;
}

/** Imagen/video → sticker WebP 512x512 (con audio: animado ≤15s) */
export async function toSticker(inPath, outPath, { animated = false, maxSeconds = 15 } = {}) {
  const vf = animated
    ? `scale=512:512:force_original_aspect_ratio=decrease,fps=15`
    : `scale=512:512:force_original_aspect_ratio=decrease,format=rgba`;
  const args = ['-y', '-i', inPath, '-vf', vf];
  if (animated) {
    args.push('-t', String(maxSeconds), '-c:v', 'libwebp', '-lossless', '0',
      '-compression_level', '6', '-q:v', '75', '-loop', '0', '-preset', 'picture', '-an');
  } else {
    args.push('-frames:v', '1', '-c:v', 'libwebp', '-q:v', '80', '-preset', 'picture');
  }
  args.push(outPath);
  await run(ffmpegPath, args);
  return outPath;
}

/** Sticker WebP → PNG (sharp extrae el primer frame; ffmpeg-static no decodifica webp animados) */
export async function toImage(inPath, outPath) {
  try {
    const { default: sharp } = await import('sharp');
    await sharp(inPath).png().toFile(outPath);
    return outPath;
  } catch {
    await run(ffmpegPath, ['-y', '-i', inPath, '-frames:v', '1', outPath]);
    return outPath;
  }
}
