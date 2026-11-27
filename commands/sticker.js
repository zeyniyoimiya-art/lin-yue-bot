// commands/sticker.js — stickers con ffmpeg (+ sound stickers con wa-sound-sticker)
import { config } from '../config.js';
import { mediaToFile, toSticker, toImage, tmpFile, quotedMessage, ensureFfmpegOnPath } from '../lib/media.js';

const SOUND_ARGS = /^(sound|audio|snd|sonido)$/i;

export const commands = [
  {
    name: 's',
    aliases: ['sticker', 'stickers', 'stiker'],
    category: 'stickers',
    desc: 'Imagen/video → sticker (con audio: .s sound)',
    usage: '.s (imagen o video) · .s sound (video → sticker CON AUDIO)',
    execute: async (ctx) => {
      const q = quotedMessage(ctx.msg);
      const isVideo = Boolean(ctx.msg.message?.videoMessage || q?.videoMessage);
      const hasMedia = Boolean(
        ctx.msg.message?.imageMessage || ctx.msg.message?.videoMessage
        || q?.imageMessage || q?.videoMessage,
      );
      const sound = (ctx.args || []).some((a) => SOUND_ARGS.test(a));

      if (!hasMedia) {
        return ctx.reply(
          `Responde a una imagen o video con *${config.prefix}s*\n`
          + `🔊 Para sticker CON AUDIO: responde a un VIDEO con *${config.prefix}s sound* (máx 5 s)`,
        );
      }
      if (sound && !isVideo) {
        return ctx.reply(
          '🔊 *Sound sticker*\n\n'
          + `Responde a un VIDEO con *${config.prefix}s sound* (o ${config.prefix}s audio).\n`
          + 'WhatsApp conserva hasta **5 segundos** de audio del video 🎵',
        );
      }

      await ctx.react('⏳');
      const inPath = tmpFile('in');
      const outPath = tmpFile('webp');
      try {
        const media = await mediaToFile(ctx.msg, inPath);
        if (!media) return ctx.reply('❌ No pude descargar el medio.');

        // 🔊 sound sticker: video con su audio nativo (wa-sound-sticker — librería gratis)
        if (sound) {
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

        const animated = media.type === 'video';
        await toSticker(media.path, outPath, { animated });
        await ctx.sock.sendMessage(ctx.jid, { sticker: { url: outPath } }, { quoted: ctx.msg });
        await ctx.react('✅');
      } finally {
        for (const f of [inPath, outPath]) {
          try { (await import('node:fs')).rmSync(f, { force: true }); } catch { /* noop */ }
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
