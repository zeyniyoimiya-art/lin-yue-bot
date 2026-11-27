// lib/download.js — wrapper de yt-dlp (YouTube, TikTok, IG, FB, X...)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const YTDLP_INSTALL_HINT =
  '⚠️ *yt-dlp* no está instalado.\n' +
  'Windows: `winget install yt-dlp.yt-dlp`\n' +
  'Linux/Mac: `pip3 install -U yt-dlp`\n' +
  'Luego reinicia el bot.';

export function ytdlpAvailable() {
  return new Promise(resolve => {
    const p = spawn('yt-dlp', ['--version'], { windowsHide: true });
    p.on('error', () => resolve(false));
    p.on('close', code => resolve(code === 0));
  });
}

function runYtDlp(args, timeout = 240000) {
  return new Promise((resolve, reject) => {
    const p = spawn('yt-dlp', args, { windowsHide: true });
    let out = '', err = '';
    const timer = setTimeout(() => { try { p.kill(); } catch {} reject(new Error('descarga muy lenta (timeout)')); }, timeout);
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', e => {
      clearTimeout(timer);
      reject(new Error(e.code === 'ENOENT' ? 'YTDLP_MISSING' : e.message));
    });
    p.on('close', code => {
      clearTimeout(timer);
      code === 0 ? resolve({ out, err }) : reject(new Error(err || `yt-dlp exit ${code}`));
    });
  });
}

function friendlyError(msg) {
  const m = String(msg);
  if (m === 'YTDLP_MISSING') return YTDLP_INSTALL_HINT;
  if (/Unsupported URL/i.test(m)) return '🔗 No reconozco ese enlace — verifica la URL.';
  if (/Video unavailable|removed|deleted/i.test(m)) return '❌ El video no está disponible (borrado o privado).';
  if (/Private video|login required|sign in/i.test(m)) return '🔒 Contenido privado — no puedo descargarlo.';
  if (/Sign in to confirm/i.test(m)) return '🚫 YouTube pide inicio de sesión para este video.';
  if (/MaxFileSize|max.filesize/i.test(m)) return '📦 El archivo es demasiado grande para WhatsApp.';
  if (/timeout/i.test(m)) return '⏱️ La descarga tardó demasiado — intenta con un video más corto.';
  return '❌ No pude descargar: ' + m.split('\n').filter(Boolean).slice(-1)[0].slice(0, 200);
}

/**
 * Descarga con yt-dlp.
 * @param {string} target URL o query (con { search: true } usa ytsearch1:)
 * @param {{ audio?: boolean, search?: boolean, maxMB?: number }} opts
 * @returns {Promise<{ file: string, dir: string, title: string, size: number }>}
 */
export async function ytdl(target, { audio = false, search = false, maxMB = 64 } = {}) {
  if (!(await ytdlpAvailable())) throw new Error('YTDLP_MISSING');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyb-dl-'));
  const tpl = path.join(dir, 'media.%(ext)s');
  const args = [
    '--no-playlist', '--no-warnings', '--newline',
    '--print', '%(title)s',
    '-o', tpl,
    '--merge-output-format', 'mp4',
    '-f', 'bv*[height<=720]+ba/b/bv*[height<=720]/b',
  ];
  if (audio) args.push('-x', '--audio-format', 'mp3', '--audio-quality', '0');
  args.push(search ? `ytsearch1:${target}` : target);

  let out = '';
  try {
    ({ out } = await runYtDlp(args));
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw new Error(friendlyError(e.message));
  }

  const file = fs.readdirSync(dir)
    .map(f => path.join(dir, f))
    .find(f => !f.endsWith('.part') && !f.endsWith('.ytdl'));
  if (!file || !fs.existsSync(file)) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw new Error('❌ yt-dlp terminó pero no produjo archivo.');
  }
  const size = fs.statSync(file).size;
  if (size > maxMB * 1024 * 1024) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw new Error(`📦 El archivo pesa ${(size / 1048576).toFixed(1)} MB (máx ${maxMB} MB).`);
  }
  const title = out.split(/\r?\n/).find(l => l.trim() && !l.startsWith('[')) || 'descarga';
  return { file, dir, title: title.trim().slice(0, 80), size };
}

export function cleanup(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}
