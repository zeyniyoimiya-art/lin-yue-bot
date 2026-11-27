// commands/sticker.js — stickers con ffmpeg
import { config } from '../config.js';
import { mediaToFile, toSticker, toImage, tmpFile, quotedMessage } from '../lib/media.js';

export const commands = [
  {
    name: 's',
    aliases: ['sticker', 'stickers', 'stiker'],
    category: 'stickers',
    desc: 'Imagen/video → sticker',
    usage: '.s (responde a una imagen o video)',
    execute: async (ctx) => {
      const q = quotedMessage(ctx.msg);
      const hasMedia = ctx.msg.message?.imageMessage || ctx.msg.message?.videoMessage
        || q?.imageMessage || q?.videoMessage;
      if (!hasMedia) {
        return ctx.reply(`Responde a una imagen o video con *${config.prefix}s*\nEj: ${config.prefix}s (citando la imagen)`);
      }
      await ctx.react('⏳');
      const inPath = tmpFile('in');
      const outPath = tmpFile('webp');
      try {
        const media = await mediaToFile(ctx.msg, inPath);
        if (!media) return ctx.reply('❌ No pude descargar el medio.');
        const animated = media.type === 'video';
        await toSticker(media.path, outPath, { animated });
        await ctx.sock.sendMessage(ctx.jid, { sticker: { url: outPath } }, { quoted: ctx.msg });
        await ctx.react('✅');
      } finally {
        for (const f of [inPath, outPath]) {
          try { (await import('node:fs')).rmSync(f, { force: true }); } catch {}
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
          try { (await import('node:fs')).rmSync(f, { force: true }); } catch {}
        }
      }
    },
  },
];
