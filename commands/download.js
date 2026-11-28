// commands/download.js — descargadores (yt-dlp): YouTube, TikTok, IG, FB, X
import { config } from '../config.js';
import { ytdl, cleanup } from '../lib/download.js';
import { probeDuration } from '../lib/media.js';
import { withRetry } from '../lib/retry.js';

async function sendResult(ctx, { file, dir, title }, { asAudio = false } = {}) {
  try {
    await ctx.react('✅');
    await ctx.reply(`✅ *${title}*`);
    if (asAudio) {
      await withRetry(() => ctx.sock.sendMessage(ctx.jid, {
        audio: { url: file },
        mimetype: 'audio/mpeg',
        fileName: `${title}.mp3`,
      }, { quoted: ctx.msg }), { label: 'dl-audio' });
    } else {
      // Baileys NO calcula seconds para video → sin esto WA muestra 0:00
      const d = await probeDuration(file);
      const seconds = d > 0 ? Math.max(1, Math.round(d)) : undefined;
      await withRetry(() => ctx.sock.sendMessage(ctx.jid, {
        video: { url: file },
        seconds,
        caption: title,
        mimetype: 'video/mp4',
      }, { quoted: ctx.msg }), { label: 'dl-video' });
    }
  } finally {
    cleanup(dir);
  }
}

function needUrl(ctx, help) {
  if (!ctx.args[0]) { ctx.reply(help); return false; }
  return true;
}

const VIDEO_HELP = `Uso: ${config.prefix}yt <url de YouTube>\nEj: ${config.prefix}yt https://youtu.be/dQw4w9WgXcQ`;
const ANY_HELP = `Uso: ${config.prefix}__CMD__ <url>`;

export const commands = [
  {
    name: 'yt',
    aliases: ['ytmp4', 'video', 'youtube'],
    category: 'descargas',
    desc: 'Video de YouTube (hasta 720p)',
    usage: '.yt <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, VIDEO_HELP)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
  {
    name: 'yta',
    aliases: ['song', 'mp3', 'audio', 'ytmp3'],
    category: 'descargas',
    desc: 'Audio de YouTube en MP3',
    usage: '.yta <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}yta <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { audio: true, maxMB: 32 });
      await sendResult(ctx, r, { asAudio: true });
    },
  },
  {
    name: 'play',
    aliases: ['buscar', 'playmusic'],
    category: 'descargas',
    desc: 'Busca en YouTube y baja el audio',
    usage: '.play <nombre de canción>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}play <nombre>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.text, { audio: true, search: true, maxMB: 32 });
      await sendResult(ctx, r, { asAudio: true });
    },
  },
  {
    name: 'tiktok',
    aliases: ['tt', 'tik'],
    category: 'descargas',
    desc: 'Video de TikTok sin marca de agua',
    usage: '.tiktok <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}tiktok <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
  {
    name: 'ig',
    aliases: ['instagram', 'insta'],
    category: 'descargas',
    desc: 'Video/reel de Instagram',
    usage: '.ig <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}ig <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
  {
    name: 'fb',
    aliases: ['facebook'],
    category: 'descargas',
    desc: 'Video de Facebook',
    usage: '.fb <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}fb <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
  {
    name: 'tw',
    aliases: ['twitter', 'x'],
    category: 'descargas',
    desc: 'Video de Twitter / X',
    usage: '.tw <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}tw <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
  {
    name: 'media',
    aliases: ['dl', 'download', 'bajar'],
    category: 'descargas',
    desc: 'Descarga genérica (cualquier URL que yt-dlp soporte)',
    usage: '.media <url>',
    execute: async (ctx) => {
      if (!needUrl(ctx, `Uso: ${config.prefix}media <url>`)) return;
      await ctx.react('⏳');
      const r = await ytdl(ctx.args[0], { maxMB: 64 });
      await sendResult(ctx, r);
    },
  },
];
