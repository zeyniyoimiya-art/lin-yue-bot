// commands/sticker.js — .s normal · .sg animado (≤16 s) · .ss con sonido (≤16 s)
import fs from 'node:fs';
import { config } from '../config.js';
import { mediaToFile, toSticker, toImage, stickerToVideo, tmpFile, quotedMessage, ensureFfmpegOnPath } from '../lib/media.js';
import { withRetry } from '../lib/retry.js';

const SOUND_ARGS = /^(sound|audio|snd|sonido)$/i;
const GIF_ARGS = /^(gif|anim|animado|animated)$/i;

// Extensión IMPORTA: la lib decide video-vs-imagen por ext del archivo
// (guardar como .in/.bin hacía que tratara el MP4 como imagen → "unsupported image format")
export const inputExt = (isVideo) => (isVideo ? 'mp4' : 'jpg');

// tope de sonido: config.maxSoundSec (default 60 s; .env SOUND_MAX_SEC para retar a WhatsApp)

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
🎞️ *${config.prefix}sg* → sticker animado (video/GIF, hasta 16 s)
🔊 *${config.prefix}ss* → sticker CON AUDIO (suena todo; tope = archivo ~950KB)`,
  sound: `🔊 *Sound sticker*
Responde a un VIDEO con *${config.prefix}ss* (o ${config.prefix}s sound).
Suena TODO el video — el límite es el **archivo (~950 KB ≈ 10 min)**, no el reloj 🎵
(SOUND_MAX_SEC en .env sube el techo de seguridad)`,
  anim: `🎞️ *Sticker animado*
Responde a un VIDEO o GIF con *${config.prefix}sg* (hasta 16 s).
Para imágenes usa *${config.prefix}s* (normal).`,
};

/** mode: 'static' | 'animated' | 'sound' */
async function buildAndSend(ctx, mode) {
  const { isVideo, hasMedia, soundArg, gifArg } = mediaParts(ctx);
  // compat: .s sound → sonido · .s gif → animado
  if (mode === 'static' && soundArg) mode = 'sound';
  if (mode === 'static' && gifArg) mode = 'animated';

  // ayuda rápida según la forma del mensaje
  if (!hasMedia) return ctx.reply(HELP.none);
  if (mode === 'sound' && !isVideo) return ctx.reply(HELP.sound);
  if (mode === 'animated' && !isVideo) return ctx.reply(HELP.anim);

  await ctx.react('⏳');
  const rawPath = tmpFile('dl');
  const outPath = tmpFile('webp');
  let inPath = null;
  try {
    const media = await mediaToFile(ctx.msg, rawPath);
    if (!media) return ctx.reply('❌ No pude descargar el medio.');

    // extensión SIEMPRE según el TIPO REAL descargado (mata la clase entera
    // de bugs ext-vs-contenido: el tipo viene del campo protobuf de WhatsApp)
    inPath = tmpFile(inputExt(media.type === 'video'));
    fs.renameSync(media.path, inPath);

    // validación por contenido (manda lo descargado, no la forma del mensaje)
    if (mode === 'sound' && media.type !== 'video') return ctx.reply(HELP.sound);
    if (mode === 'animated' && media.type !== 'video') return ctx.reply(HELP.anim);

    // 🔊 sound sticker: video con su audio nativo (vendor wa-sound-sticker, MIT)
    if (mode === 'sound') {
      try {
        const { sendSoundSticker } = await import('../vendor/wa-sound-sticker/index.js');
        const baileysMod = await import('baileys'); // nuestra copia: evita doble módulo
        ensureFfmpegOnPath();
        await withRetry(() => sendSoundSticker(ctx.sock, ctx.jid, {
          filePath: inPath,
          useVideoAudio: true,
          fit: 'cover',
          maxDurationSec: config.maxSoundSec, // hasta 60 s por defecto (configurable)
          packName: config.botName,
          publisher: config.botName,
          emojis: ['🔊'],
          quoted: ctx.msg,
          baileys: baileysMod,
        }), { label: 's:sound' });
        await ctx.react('✅');
        return;
      } catch (e) {
        console.error('[s:sound]', e?.message || e);
        await ctx.reply(`⚠️ Sound sticker falló (${e?.message || 'sin audio'}); mando un sticker normal.`);
        // fallback: continúa con el sticker normal de abajo
      }
    }

    const animated = mode === 'animated';
    await toSticker(inPath, outPath, { animated });
    await withRetry(() => ctx.sock.sendMessage(
      ctx.jid,
      { sticker: { url: outPath }, ...(animated ? { isAnimated: true } : {}) },
      { quoted: ctx.msg },
    ), { label: 'sticker' });
    await ctx.react('✅');
  } finally {
    for (const f of [rawPath, inPath, outPath]) {
      if (!f) continue;
      try { fs.rmSync(f, { force: true }); } catch { /* noop */ }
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
    desc: 'Video/GIF → sticker animado (hasta 16 s)',
    usage: '.sg (responde a un video o GIF, hasta 16 s)',
    execute: (ctx) => buildAndSend(ctx, 'animated'),
  },
  {
    name: 'ss',
    aliases: ['sound', 'audio', 'snd', 'sonido', 'stickersound'],
    category: 'stickers',
    desc: 'Video → sticker CON AUDIO (límite por archivo ~950KB ≈ 10 min)',
    usage: '.ss (responde a un video — suena todo; tope ~950KB de archivo)',
    execute: (ctx) => buildAndSend(ctx, 'sound'),
  },
  {
    name: 'tov',
    aliases: ['tovideo', 'tovid', 'stov', 'sv'],
    category: 'stickers',
    desc: 'Sticker → VIDEO (si tiene sonido, sale con audio)',
    usage: '.tov (responde a un sticker)',
    execute: async (ctx) => {
      const q = quotedMessage(ctx.msg);
      const content = q || ctx.msg.message || {};
      const isSticker = Boolean(
        content.stickerMessage || content.audioStickerMessage
        || ctx.msg.message?.stickerMessage || ctx.msg.message?.audioStickerMessage,
      );
      if (!isSticker) {
        return ctx.reply(
          `Responde a un sticker con *${config.prefix}tov*\n`
          + '🎬 Sale un VIDEO — si el sticker tiene sonido, el video sale con audio (perfecto para alarmas 😎)',
        );
      }
      await ctx.react('⏳');
      const webp = tmpFile('webp');
      const media = tmpFile('mp4');
      let audio = null;
      try {
        const baileysMod = await import('baileys');
        const { extractSoundStickerInfo, downloadSoundSticker } = await import('../vendor/wa-sound-sticker/index.js');
        const info = extractSoundStickerInfo(content);
        let result;
        if (info?.hasAudio) {
          // sticker con audio → bajamos webp + ogg y los unimos
          const dl = await downloadSoundSticker({ key: ctx.msg.key, message: content }, { baileys: baileysMod });
          fs.writeFileSync(webp, dl.stickerBuffer);
          audio = tmpFile('ogg');
          fs.writeFileSync(audio, dl.audioBuffer);
          result = await stickerToVideo(webp, media, { audioPath: audio });
        } else {
          const dl = await mediaToFile(ctx.msg, webp);
          if (!dl) return ctx.reply('❌ No pude descargar el sticker.');
          result = await stickerToVideo(webp, media, {});
        }
        const secs = Math.max(1, Math.round(result.durationSec));
        await withRetry(() => ctx.sock.sendMessage(
          ctx.jid,
          { video: { url: result.outPath, mimetype: 'video/mp4' }, seconds: secs, caption: `🎬 Video listo — ${secs} s${info?.emojis ? `\n${info.emojis}` : ''}` },
          { quoted: ctx.msg },
        ), { label: 'tov' });
        await ctx.react('✅');
      } catch (e) {
        console.error('[tov]', e?.message || e);
        let diag = '';
        try {
          const { statSync } = await import('node:fs');
          const a = sticker.audioPath ? statSync(sticker.audioPath).size : 0;
          const w = statSync(webp).size;
          diag = `\n(audio ${a} B · webp ${w} B)`;
        } catch { /* noop */ }
        await ctx.reply(`⚠️ No pude convertir el sticker: ${e.message}${diag}`);
      } finally {
        for (const f of [webp, media, audio]) {
          if (!f) continue;
          try { fs.rmSync(f, { force: true }); } catch { /* noop */ }
        }
      }
    },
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
        await withRetry(() => ctx.sock.sendMessage(ctx.jid, { image: { url: outPath }, caption: '🖼️' }, { quoted: ctx.msg }), { label: 'img' });
        await ctx.react('✅');
      } finally {
        for (const f of [inPath, outPath]) {
          try { fs.rmSync(f, { force: true }); } catch { /* noop */ }
        }
      }
    },
  },
];
