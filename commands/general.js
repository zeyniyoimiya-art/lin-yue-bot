// commands/general.js — menú y comandos básicos
import { config } from '../config.js';
import { byCategory, commands } from '../core/registry.js';

export const CATEGORY_LABELS = {
  general: '⭐ General',
  descargas: '📥 Descargas',
  ia: '🤖 IA',
  juegos: '🎮 Juegos',
  herramientas: '🛠️ Herramientas',
  grupo: '👥 Grupo',
  stickers: '🖼️ Stickers',
  diversion: '😂 Diversión',
};

export function buildMenu() {
  const p = config.prefix;
  const lines = [
    `*༺ ${config.botName} ༻*`,
    `Prefix: \`${p}\` · ${commands.size} comandos`,
    '',
  ];
  for (const [cat, list] of byCategory()) {
    lines.push(`*${CATEGORY_LABELS[cat] || cat}*`);
    for (const c of list) {
      const alias = c.aliases?.length ? ` (${c.aliases.map(a => p + a).join(', ')})` : '';
      lines.push(`• \`${p}${c.name}\`${alias} — ${c.desc || ''}`);
    }
    lines.push('');
  }
  lines.push(`📡 Canal: ${config.channelUrl}`);
  return lines.join('\n').slice(0, 5500);
}

export const commands_list = [
  {
    name: 'menu',
    aliases: ['help', 'menú', 'comandos'],
    category: 'general',
    desc: 'Muestra el menú completo',
    usage: '.menu',
    execute: async (ctx) => ctx.reply(buildMenu()),
  },
  {
    name: 'ping',
    aliases: ['pong'],
    category: 'general',
    desc: 'Latencia del bot',
    usage: '.ping',
    execute: async (ctx) => {
      const t = Date.now();
      await ctx.reply(`🏓 Pong! ${Date.now() - t} ms`);
    },
  },
  {
    name: 'owner',
    aliases: ['dueno'],
    category: 'general',
    desc: 'Número del owner del bot',
    usage: '.owner',
    execute: async (ctx) =>
      ctx.reply(`👑 *Owner* de ${config.botName}\n📱 +${config.ownerNumber}\n🔗 https://wa.me/${config.ownerNumber}`),
  },
  {
    name: 'info',
    aliases: ['botinfo', 'about'],
    category: 'general',
    desc: 'Información del bot',
    usage: '.info',
    execute: async (ctx) => {
      const up = Math.round(process.uptime());
      const h = Math.floor(up / 3600), m = Math.floor((up % 3600) / 60);
      await ctx.reply(
        `🤖 *${config.botName}*\n` +
        `📦 Comandos: ${commands.size}\n` +
        `⏱️ Activo: ${h}h ${m}m\n` +
        `🟢 Node: ${process.version}\n` +
        `📡 Canal: ${config.channelUrl}`
      );
    },
  },
  {
    name: 'uptime',
    category: 'general',
    desc: 'Tiempo encendido',
    usage: '.uptime',
    execute: async (ctx) => {
      const up = Math.round(process.uptime());
      const h = Math.floor(up / 3600), m = Math.floor((up % 3600) / 60), s = up % 60;
      await ctx.reply(`⏱️ ${h}h ${m}m ${s}s`);
    },
  },
  {
    name: 'source',
    aliases: ['repo', 'codigo'],
    category: 'general',
    desc: 'Repositorio del bot',
    usage: '.source',
    execute: async (ctx) => ctx.reply(`💻 https://github.com/zeyniyoimiya-art/lin-yue-bot`),
  },
];

export { commands_list as commands };
