// commands/tools.js — herramientas útiles
import QRCode from 'qrcode';
import { config } from '../config.js';
import { search, translate, weather, weatherText, shorten, ipInfo, getJSON } from '../lib/net.js';

export function calc(expr) {
  const clean = String(expr).trim();
  if (!clean) throw new Error('expresión vacía');
  if (!/^[0-9+\-*/().%\s]+$/.test(clean)) throw new Error('solo números y operadores + - * / % ( )');
  const val = Function(`"use strict"; return (${clean})`)();
  if (typeof val !== 'number' || !isFinite(val)) throw new Error('resultado inválido');
  return Math.round(val * 1e10) / 1e10;
}

export const commands = [
  {
    name: 'qr',
    category: 'herramientas',
    desc: 'Genera un código QR',
    usage: '.qr <texto|url>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}qr <texto|url>`);
      const buf = await QRCode.toBuffer(ctx.text.slice(0, 800), { width: 400, margin: 1 });
      await ctx.sock.sendMessage(ctx.jid, { image: buf, caption: '🔳 QR generado' }, { quoted: ctx.msg });
    },
  },
  {
    name: 'calc',
    aliases: ['calculadora', 'math2'],
    category: 'herramientas',
    desc: 'Calculadora segura',
    usage: '.calc 2+2*3',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}calc <expresión>`);
      try { ctx.reply(`🧮 = *${calc(ctx.text)}*`); }
      catch (e) { ctx.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'base64',
    aliases: ['b64'],
    category: 'herramientas',
    desc: 'Codifica/decodifica base64',
    usage: '.base64 <texto> · .base64 -d <b64>',
    execute: async (ctx) => {
      const decode = ctx.args[0] === '-d' || ctx.args[0] === '--decode';
      const payload = decode ? ctx.args.slice(1).join(' ') : ctx.text;
      if (!payload) return ctx.reply(`Uso: ${config.prefix}base64 <texto>\n      ${config.prefix}base64 -d <base64>`);
      try {
        const out = decode
          ? Buffer.from(payload, 'base64').toString('utf8')
          : Buffer.from(payload, 'utf8').toString('base64');
        ctx.reply('🔤 ' + out.slice(0, 3500));
      } catch { ctx.reply('❌ base64 inválido'); }
    },
  },
  {
    name: 'traducir',
    aliases: ['translate', 'tr'],
    category: 'herramientas',
    desc: 'Traduce a español (o el idioma que digas)',
    usage: '.traducir [lang] <texto>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}traducir <texto>\n      ${config.prefix}traducir en <texto>`);
      const maybeLang = (ctx.args[0] || '').toLowerCase();
      const isLang = /^[a-z]{2}$/.test(maybeLang);
      const target = isLang ? maybeLang : 'es';
      const text = isLang ? ctx.args.slice(1).join(' ') : ctx.text;
      if (!text) return ctx.reply('Escribe algo para traducir.');
      await ctx.react('🌍');
      const out = await translate(text, target);
      ctx.reply(`🌐 *Traducción (${target}):*\n${out}`);
    },
  },
  {
    name: 'clima',
    aliases: ['weather', 'tiempo'],
    category: 'herramientas',
    desc: 'Clima de una ciudad',
    usage: '.clima <ciudad>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}clima <ciudad>`);
      await ctx.react('🌤️');
      const w = await weather(ctx.text);
      ctx.reply(weatherText(w));
    },
  },
  {
    name: 'wiki',
    aliases: ['wikipedia'],
    category: 'herramientas',
    desc: 'Resumen de Wikipedia',
    usage: '.wiki <tema>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}wiki <tema>`);
      await ctx.react('📚');
      const data = await getJSON(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(ctx.text)}`);
      if (data?.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') {
        return ctx.reply('❌ No encontré artículo para eso.');
      }
      ctx.reply(`📚 *${data.title}*\n\n${(data.extract || 'Sin resumen.').slice(0, 900)}\n\n🔗 ${data.content_urls?.desktop?.page || ''}`);
    },
  },
  {
    name: 'buscar',
    aliases: ['search', 'google', 'ddg'],
    category: 'herramientas',
    desc: 'Busca en la web (DuckDuckGo)',
    usage: '.buscar <qué buscar>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}buscar <texto>`);
      await ctx.react('🔎');
      const results = await search(ctx.text, 5);
      if (!results.length) return ctx.reply('🔍 Sin resultados.');
      const body = results.map((r, i) =>
        `${i + 1}. *${r.title}*\n   ${r.url}${r.snippet ? `\n   _${r.snippet.slice(0, 120)}_` : ''}`
      ).join('\n\n');
      ctx.reply(`🔎 Resultados para *${ctx.text}*:\n\n${body}`.slice(0, 3500));
    },
  },
  {
    name: 'acortar',
    aliases: ['short', 'shorten'],
    category: 'herramientas',
    desc: 'Acorta una URL',
    usage: '.acortar <url>',
    execute: async (ctx) => {
      const url = ctx.args[0];
      if (!url) return ctx.reply(`Uso: ${config.prefix}acortar <url>`);
      if (!/^https?:\/\//i.test(url)) return ctx.reply('Empieza con http:// o https://');
      const short = await shorten(url);
      ctx.reply(`🔗 ${short}`);
    },
  },
  {
    name: 'ip',
    aliases: ['geoip'],
    category: 'herramientas',
    desc: 'Info de una IP (o la tuya)',
    usage: '.ip [ip]',
    execute: async (ctx) => {
      await ctx.react('📍');
      const d = await ipInfo(ctx.args[0] || '');
      ctx.reply(
        `📍 *IP:* ${d.ip}\n` +
        `🏙️ ${[d.city, d.region].filter(Boolean).join(', ')}\n` +
        `🌍 ${d.country || ''} ${d.calling_code || ''}\n` +
        `ISP: ${d.connection?.isp || '—'}\n` +
        `Zona horaria: ${d.timezone?.id || '—'}`
      );
    },
  },
];
