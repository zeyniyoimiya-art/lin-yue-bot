// commands/group.js — administración de grupos
import { config } from '../config.js';
import { groupSettings, save } from '../core/store.js';

async function getMeta(ctx) {
  if (!ctx.jid.endsWith('@g.us')) return null;
  return ctx.sock.groupMetadata(ctx.jid).catch(() => null);
}

function memberNum(jid) { return String(jid).split('@')[0].split(':')[0]; }

function findParticipant(meta, num) {
  return meta?.participants?.find(p => memberNum(p.id) === num);
}

function botIsAdmin(meta, sock) {
  const botNum = memberNum(sock.user?.id || '');
  return !!findParticipant(meta, botNum)?.admin;
}

function targetOf(ctx) {
  const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
  if (mentioned?.length) return mentioned[0];
  const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
  if (quoted) return quoted.replace(/:\d+@/, '@');
  return null;
}

async function requireAdmin(ctx, { needBot = true } = {}) {
  const meta = await getMeta(ctx);
  if (!meta) { await ctx.reply('👥 Este comando es solo para grupos.'); return null; }
  const senderNum = memberNum(ctx.sender);
  const sender = findParticipant(meta, senderNum);
  const senderAdmin = ctx.isOwner || !!sender?.admin;
  if (!senderAdmin) { await ctx.reply('🔒 Necesitas ser admin del grupo.'); return null; }
  if (needBot && !botIsAdmin(meta, ctx.sock)) {
    await ctx.reply('🤖 Necesito ser admin para esto (hazme admin primero).'); return null;
  }
  return meta;
}

export const commands = [
  {
    name: 'kick',
    aliases: ['ban', 'echar'],
    category: 'grupo',
    desc: 'Expulsa a un miembro (@menciona)',
    usage: '.kick @usuario',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx);
      if (!meta) return;
      const target = targetOf(ctx);
      if (!target) return ctx.reply(`Menciona a quien expulsar. Ej: ${config.prefix}kick @usuario`);
      const targetNum = memberNum(target);
      if (targetNum === config.ownerNumber) return ctx.reply('🙅 No puedo expulsar al owner.');
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'remove');
      ctx.reply(`👋 Expulsado a +${targetNum}`);
    },
  },
  {
    name: 'promote',
    aliases: ['haceradmin'],
    category: 'grupo',
    desc: 'Hace admin a un miembro',
    usage: '.promote @usuario',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx);
      if (!meta) return;
      const target = targetOf(ctx);
      if (!target) return ctx.reply(`Menciona a quién promover. Ej: ${config.prefix}promote @usuario`);
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'promote');
      ctx.reply('⬆️ Promovido a admin');
    },
  },
  {
    name: 'demote',
    aliases: ['quitaradmin'],
    category: 'grupo',
    desc: 'Quita admin a un miembro',
    usage: '.demote @usuario',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx);
      if (!meta) return;
      const target = targetOf(ctx);
      if (!target) return ctx.reply(`Menciona a quién degradar. Ej: ${config.prefix}demote @usuario`);
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'demote');
      ctx.reply('⬇️ Quitado de admins');
    },
  },
  {
    name: 'tagall',
    aliases: ['todos', 'everyone'],
    category: 'grupo',
    desc: 'Menciona a todos los miembros',
    usage: '.tagall [texto]',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx, { needBot: false });
      if (!meta) return;
      const ids = meta.participants.map(p => p.id);
      const nums = ids.map(id => `@${memberNum(id)}`).join(' ');
      const text = `📢 *${ctx.text || 'Atención a todos'}*\n\n${nums}`;
      await ctx.sock.sendMessage(ctx.jid, { text, mentions: ids }, { quoted: ctx.msg });
    },
  },
  {
    name: 'hidetag',
    aliases: ['oculto'],
    category: 'grupo',
    desc: 'Menciona a todos sin mostrar los @',
    usage: '.hidetag <texto>',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx, { needBot: false });
      if (!meta) return;
      const ids = meta.participants.map(p => p.id);
      await ctx.sock.sendMessage(ctx.jid, {
        text: `📢 ${ctx.text || 'Mensaje para todos'}`,
        mentions: ids,
      }, { quoted: ctx.msg });
    },
  },
  {
    name: 'antilink',
    aliases: ['antilinks'],
    category: 'grupo',
    desc: 'Activa/desactiva anti-links',
    usage: '.antilink on|off',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx, { needBot: false });
      if (!meta) return;
      const arg = (ctx.args[0] || '').toLowerCase();
      if (!['on', 'off', 'enable', 'disable', 'true', 'false'].includes(arg)) {
        const cur = groupSettings(ctx.jid).antilink;
        return ctx.reply(`🔗 Anti-links está *${cur ? 'ON' : 'OFF'}*\nUso: ${config.prefix}antilink on|off`);
      }
      const on = ['on', 'enable', 'true'].includes(arg);
      groupSettings(ctx.jid).antilink = on;
      save();
      ctx.reply(`🔗 Anti-links *${on ? 'activado ✅' : 'desactivado ❌'}*`);
    },
  },
  {
    name: 'welcome',
    aliases: ['bienvenida'],
    category: 'grupo',
    desc: 'Activa/desactiva la bienvenida',
    usage: '.welcome on|off',
    groupOnly: true,
    execute: async (ctx) => {
      const meta = await requireAdmin(ctx, { needBot: false });
      if (!meta) return;
      const arg = (ctx.args[0] || '').toLowerCase();
      if (!['on', 'off', 'enable', 'disable', 'true', 'false'].includes(arg)) {
        const cur = groupSettings(ctx.jid).welcome;
        return ctx.reply(`👋 Bienvenida está *${cur ? 'ON' : 'OFF'}*\nUso: ${config.prefix}welcome on|off`);
      }
      const on = ['on', 'enable', 'true'].includes(arg);
      groupSettings(ctx.jid).welcome = on;
      save();
      ctx.reply(`👋 Bienvenida *${on ? 'activada ✅' : 'desactivada ❌'}*`);
    },
  },
];
