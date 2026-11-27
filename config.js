// config.js — configuración central + loader de .env sin dependencias
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
} catch { /* sin .env */ }

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(ROOT, 'data');
export const AUTH_DIR = path.join(DATA_DIR, 'auth');
export const COMMANDS_DIR = path.join(ROOT, 'commands');

export const config = {
  botName: process.env.BOT_NAME || 'Lin Yue Bot',
  prefix: process.env.PREFIX || '.',
  ownerNumber: (process.env.OWNER_NUMBER || '59177102832').replace(/\D/g, ''),
  channelUrl: 'https://whatsapp.com/channel/0029VaryRjl0rGiEVQJCdg1c',
  // IA — NVIDIA NIM: la ÚNICA API key del bot (gratis en build.nvidia.com, sin tarjeta)
  nvidiaKey: process.env.NVIDIA_API_KEY || '',
  nvidiaModel: process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct',

  // Sound stickers: el LÍMITE REAL es el archivo (~950KB ≈ 10 min de audio).
  // Esto es solo un techo de seguridad en segundos (default 600 = ~10 min).
  maxSoundSec: Math.max(5, Math.min(Number(process.env.SOUND_MAX_SEC) || 600, 900)),
};

export default config;
