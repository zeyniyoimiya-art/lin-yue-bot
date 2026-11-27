// commands/sticker.js — .s normal · .sg animado · .ss con sonido
import { config } from '../config.js';
import { mediaToFile, toSticker, toImage, tmpFile, quotedMessage, ensureFfmpegOnPath } from '../lib/media.js';

const SOUND_ARGS = /^(sound|audio|snd|sonido)$/i;
const GIF_ARGS = /^(gif|anim|animado|animated)$/i;

// Extensión IMPORTA: wa-sound-sticker decide video-vs-imagen por ext del archivo
// (guardar como .in/.bin hacía que tratara el MP4 como imagen → "unsupported image format")
export const inputExt = (isVideo) => (isVideo ? 'mp4' : 'jpg');

function mediaParts(ctx) {
  const q = quotedMessage(ctx.msg);
  const m = ctx.msg.message || {};
  return {
    isVideo: Boolean(m.videoMessage || q?.videoMessage),
    hasMedia: Boolean(m.imageMessage || m.videoMessage || q?.imageMessage || q?.videoMessage),
    soundArg: (ctx.args || []).some((a) => SOUND_ARGS.test(a)),
    gifArg: (ctx.args || []).some((a) => GIF_ARGS.test(a)),
  };
}

const HELP = {
  none: `Responde a una imagen o video con *${config.prefix}s* (normal)
🎞️ *${config.prefix}sg* → sticker animado (video/GIF)
🔊 *${config.prefix}ss* → sticker CON AUDIO (video, máx 5 s)`,
  sound: `🔊 *Sound sticker*
Responde a un VIDEO con *${config.prefix}ss* (o ${config.prefix}s sound).
WhatsApp conserva hasta **5 segundos** de audio del video 🎵`,
  anim: `🎞️ *Sticker animado*
Responde a un VIDEO o GIF con *${config.prefix}sg*.
Para imágenes usa *${config.prefix}s* (normal).`,
};

/** mode: 'static' | 'animated' | 'sound' */
async function buildAndSend(ctx, mode) {
  const { isVideo, hasMedia, soundArg, gifArg } = mediaParts(ctx);
  // compat: .s sound → sonido · .s gif → animado
  if (mode === 'static' && soundArg) mode = 'sound';
  if (mode === 'static' && gifArg) mode = 'animated';

  if (!hasMedia) return ctx.reply(HELP.none);
  if (mode === 'sound' && !isVideo) return ctx.reply(HELP.sound);
  if (mode === 'animated' && !isVideo) return ctx.reply(HELP.anim);

  await ctx.react('⏳');
  const inPath = tmpFile(inputExt(isVideo));
  const outPath = tmpFile('webp');
  try {
    const media = await mediaToFile(ctx.msg, inPath);
    if (!media) return ctx.reply('❌ No pude descargar el medio.');

    // 🔊 sound sticker: video con su audio nativo (wa-sound-sticker — librería gratis)
    if (mode === 'sound') {
      try {
        const { sendSoundSticker } = await import('wa-sound-sticker');
        const baileysMod = await import('baileys'); // nuestra copia: evita doble módulo
        ensureFfmpegOnPath();
        await sendSoundSticker(ctx.sock, ctx.jid, {
          filePath: media.path,
          useVideoAudio: true,
          fit: 'cover',
          maxDurationSec: 5, // límite de WhatsApp: conserva 5 s de audio
          packName: config.botName,
          publisher: config.botName,
          emojis: ['🔊'],
          quoted: ctx.msg,
          baileys: baileysMod,
        });
        await ctx.react('✅');
        return;
      } catch (e) {
        console.error('[s:sound]', e?.message || e);
        await ctx.reply(`⚠️ Sound sticker falló (${e?.message || 'sin audio'}); mando un sticker normal.`);
        // fallback: continúa con el sticker normal de abajo
      }
    }

    const animated = mode === 'animated';
    await toSticker(media.path, outPath, { animated });
    await ctx.sock.sendMessage(
      ctx.jid,
      { sticker: { url: outPath }, ...(animated ? { isAnimated: true } : {}) },
      { quoted: ctx.msg },
    );
    await ctx.react('✅');
  } finally {
    for (const f of [inPath, outPath]) {
      try { (await import('node:fs')).rmSync(f, { force: true }); } catch { /* noop */ }
    }
  }
}

export const commands = [
  {
    name: 's',
    aliases: ['sticker', 'stickers', 'stiker'],
    category: 'stickers',
    desc: 'Imagen/video → sticker normal (estático)',
    usage: '.s (imagen o video) · .s sound (compat) · .s gif (compat)',
    execute: (ctx) => buildAndSend(ctx, 'static'),
  },
  {
    name: 'sg',
    aliases: ['gif', 'anim', 'animado', 'animated', 'stickergif'],
    category: 'stickers',
    desc: 'Video/GIF → sticker animado',
    usage: '.sg (responde a un video o GIF)',
    execute: (ctx) => buildAndSend(ctx, 'animated'),
  },
  {
    name: 'ss',
    aliases: ['sound', 'audio', 'snd', 'sonido', 'stickersound'],
    category: 'stickers',
    desc: 'Video → sticker CON AUDIO (sound sticker)',
    usage: '.ss (responde a un video, máx 5 s de audio)',
    execute: (ctx) => buildAndSend(ctx, 'sound'),
  },
  {
    name: 'toimg',
    aliases: ['toimage', 'stickertoimg'],
    category: 'stickers',
    desc: 'Sticker → imagen PNG',
    usage: '.toimg (responde a un sticker)',
    execute: async (ctx) => {
      const q = quotedMessage(ctx.msg);
      const isSticker = ctx.msg.message?.stickerMessage || q?.stickerMessage;
      if (!isSticker) return ctx.reply(`Responde a un sticker con *${config.prefix}toimg*`);
      await ctx.react('⏳');
      const inPath = tmpFile('in.webp');
      const outPath = tmpFile('png');
      try {
        const media = await mediaToFile(ctx.msg, inPath);
        if (!media) return ctx.reply('❌ No pude descargar el sticker.');
        await toImage(media.path, outPath);
        await ctx.sock.sendMessage(ctx.jid, { image: { url: outPath }, caption: '🖼️' }, { quoted: ctx.msg });
        await ctx.react('✅');
      } finally {
        for (const f of [inPath, outPath]) {
          try { (await import('node:fs')).rmSync(f, { force: true }); } catch { /* noop */ }
        }
      }
    },
  },
];
