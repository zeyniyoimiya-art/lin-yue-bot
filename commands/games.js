// commands/games.js — juegos con estado efímero (60s por sesión)
import { config } from '../config.js';

const sessions = new Map(); // jid|sender -> { data, exp }

function sessKey(ctx) { return `${ctx.jid}|${ctx.sender}`; }
function setSess(ctx, data, ttl = 90000) {
  sessions.set(sessKey(ctx), { data, exp: Date.now() + ttl });
}
function getSess(ctx) {
  const s = sessions.get(sessKey(ctx));
  if (!s) return null;
  if (Date.now() > s.exp) { sessions.delete(sessKey(ctx)); return null; }
  return s.data;
}
function delSess(ctx) { sessions.delete(sessKey(ctx)); }

const BALL = ['¡Sí!', '¡No!', 'Tal vez...', 'Pregúntale a tu gato 🐈', 'Definitivamente sí ✅',
  'Definitivamente no ❌', 'Es muy probable', 'No cuentes con ello', 'Las señales dicen que sí 🌟',
  'Hmm, mejor no lo hagas', '¡Claro que sí!', 'Ninguna chance 🙅'];

const TRIVIA = [
  { q: '¿Cuántos continentes hay?', o: ['5', '6', '7', '8'], a: 2 },
  { q: '¿Cuál es el río más largo del mundo?', o: ['Amazonas', 'Nilo', 'Yangtsé', 'Mississippi'], a: 1 },
  { q: '¿En qué año llegó el hombre a la Luna?', o: ['1965', '1969', '1972', '1959'], a: 1 },
  { q: '¿Cuántos huesos tiene el cuerpo humano adulto?', o: ['186', '206', '226', '256'], a: 1 },
  { q: '¿Cuál es el planeta más grande del sistema solar?', o: ['Saturno', 'Neptuno', 'Júpiter', 'Urano'], a: 2 },
  { q: '¿Quién pintó la Mona Lisa?', o: ['Van Gogh', 'Picasso', 'Da Vinci', 'Rembrandt'], a: 2 },
  { q: '¿Cuál es el océano más grande?', o: ['Atlántico', 'Índico', 'Pacífico', 'Ártico'], a: 2 },
  { q: '¿Cuántos días tiene un año bisiesto?', o: ['365', '366', '364', '370'], a: 1 },
  { q: '¿Cuál es el metal más abundante en la corteza terrestre?', o: ['Hierro', 'Cobre', 'Aluminio', 'Oro'], a: 2 },
  { q: '¿En qué país está Machu Picchu?', o: ['Chile', 'Perú', 'Bolivia', 'Ecuador'], a: 1 },
  { q: '¿Cuánto es 2 elevado a 10?', o: ['512', '1024', '2048', '1000'], a: 1 },
  { q: '¿Cuál es el desierto más grande del mundo?', o: ['Sahara', 'Gobi', 'Antártico', 'Kalahari'], a: 2 },
];

const RIDDLES = [
  { q: 'Tiene dientes pero no muerde. ¿Qué es?', a: 'peine' },
  { q: 'Cuanto más quitas, más grande se. ¿Qué es?', a: 'un hoyo' },
  { q: 'Tiene cabeza y no cerebro, cola y no es animal. ¿Qué es?', a: 'moneda' },
  { q: 'Sube pero nunca baja, se llena y nunca se vacía. ¿Qué es?', a: 'año' },
  { q: 'Qué es tan frío que te quema si lo tocas?', a: 'hielo' },
  { q: 'Vuela sin alas, llora sin ojos. ¿Qué es?', a: 'nube' },
  { q: 'Tiene ciudades pero no casas, bosques pero no árboles. ¿Qué es?', a: 'mapa' },
  { q: 'Si me miras, no me ves. ¿Qué soy?', a: 'tu cara' },
];

const HANGMAN = ['elefante', 'mariposa', 'guitarra', 'ventana', 'murcielago', 'cuchara',
  'montaña', 'delfin', 'cerebro', 'tornillo'];

const rand = a => a[Math.floor(Math.random() * a.length)];
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

function hangmanRender(word, guessed) {
  return word.split('').map(ch => guessed.has(ch) ? ch : '_').join(' ');
}

export const commands = [
  {
    name: '8ball',
    aliases: ['bola', 'pregunta', 'magic8'],
    category: 'juegos',
    desc: 'La bola mágica responde',
    usage: '.8ball <pregunta>',
    execute: async (ctx) => ctx.reply(`🎱 ${rand(BALL)}`),
  },
  {
    name: 'dado',
    aliases: ['dice', 'roll'],
    category: 'juegos',
    desc: 'Tira un dado',
    usage: '.dado',
    execute: async (ctx) => ctx.reply(`🎲 Salio: *${1 + Math.floor(Math.random() * 6)}*`),
  },
  {
    name: 'moneda',
    aliases: ['coin', 'cara'],
    category: 'juegos',
    desc: 'Cara o cruz',
    usage: '.moneda',
    execute: async (ctx) => ctx.reply(`🪙 ${Math.random() < 0.5 ? '*Cara*' : '*Cruz*'}`),
  },
  {
    name: 'rps',
    aliases: ['ppt', 'piedra'],
    category: 'juegos',
    desc: 'Piedra, papel o tijera',
    usage: '.rps <piedra|papel|tijera>',
    execute: async (ctx) => {
      const u = norm(ctx.args[0] || '');
      const choice = /^(pa|papel)/.test(u) ? 'papel'
        : /^(t|tijera)/.test(u) ? 'tijera'
        : /^(p|piedra)/.test(u) ? 'piedra' : null;
      if (!choice) return ctx.reply(`Uso: ${config.prefix}rps <piedra|papel|tijera>`);
      const bot = rand(['piedra', 'papel', 'tijera']);
      const beats = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' };
      const result = choice === bot ? '🤝 ¡Empate!' : beats[choice] === bot ? '🏆 ¡Ganaste!' : '😈 Perdiste...';
      await ctx.reply(`Tú: *${choice}* 🤖 Yo: *${bot}*\n${result}`);
    },
  },
  {
    name: 'math',
    aliases: ['mate', 'calculo', 'matematicas'],
    category: 'juegos',
    desc: 'Adivina la respuesta matemática',
    usage: '.math (nuevo reto) · .math <respuesta>',
    execute: async (ctx) => {
      const prev = getSess(ctx);
      const arg = ctx.args[0];
      if (prev?.type === 'math' && arg !== undefined && /^-?\d+$/.test(arg)) {
        const ok = Number(arg) === prev.answer;
        delSess(ctx);
        if (ok) return ctx.reply(`✅ ¡Correcto! ${prev.expr} = ${prev.answer} 🧠`);
        return ctx.reply(`❌ Casi... la respuesta era *${prev.answer}*.`);
      }
      const ops = ['+', '-', '×'];
      const op = rand(ops);
      const a = 2 + Math.floor(Math.random() * 20);
      const b = 2 + Math.floor(Math.random() * 20);
      const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
      const expr = `${a} ${op} ${b}`;
      setSess(ctx, { type: 'math', expr, answer });
      ctx.reply(`🧠 ¿Cuánto es *${expr}*?\nResponde: \`${config.prefix}math <número>\``);
    },
  },
  {
    name: 'trivia',
    aliases: ['quiz', 'preguntate'],
    category: 'juegos',
    desc: 'Trivia con 4 opciones',
    usage: '.trivia (nueva) · .trivia <a|b|c|d>',
    execute: async (ctx) => {
      const prev = getSess(ctx);
      const arg = (ctx.args[0] || '').toLowerCase();
      if (prev?.type === 'trivia' && /^[a-d]$/.test(arg)) {
        const idx = 'abcd'.indexOf(arg);
        const ok = idx === prev.q.a;
        delSess(ctx);
        if (ok) return ctx.reply(`✅ ¡Correcto! Era: ${prev.q.o[prev.q.a]}`);
        return ctx.reply(`❌ Era: *${prev.q.o[prev.q.a]}*`);
      }
      const q = rand(TRIVIA);
      setSess(ctx, { type: 'trivia', q });
      const opts = q.o.map((o, i) => `  ${'ABCD'[i]}. ${o}`).join('\n');
      ctx.reply(`🧠 *Trivia*\n${q.q}\n${opts}\n\nResponde: \`${config.prefix}trivia a|b|c|d\``);
    },
  },
  {
    name: 'ahorcado',
    aliases: ['hangman', 'ahorca'],
    category: 'juegos',
    desc: 'Adivina la palabra',
    usage: '.ahorcado (nueva) · .ahorcado <letra|palabra>',
    execute: async (ctx) => {
      let s = getSess(ctx);
      const arg = norm(ctx.args[0] || '');
      if (!s || s.type !== 'hangman') {
        const word = rand(HANGMAN);
        s = { type: 'hangman', word, guessed: new Set(), lives: 6, over: false };
        setSess(ctx, s);
      }
      if (s.over) { delSess(ctx); return ctx.reply('Juego terminado — manda `.ahorcado` para otra.'); }
      if (arg.length === 1 && /^[a-z]$/.test(arg)) {
        if (s.guessed.has(arg)) return ctx.reply(`Ya usaste \`${arg}\`: ${hangmanRender(s.word, s.guessed)}`);
        s.guessed.add(arg);
        if (!s.word.includes(arg)) s.lives -= 1;
      } else if (arg.length > 1) {
        if (arg === norm(s.word)) { delSess(ctx); return ctx.reply(`🎉 ¡Ganaste! La palabra era *${s.word}*`); }
        s.lives -= 1;
      } else {
        return ctx.reply(`🪢 *Ahorcado*\n${hangmanRender(s.word, s.guessed)}\nVidas: ${'❤️'.repeat(s.lives)}\n\nResponde: \`${config.prefix}ahorcado letra\``);
      }
      const won = [...s.word].every(ch => s.guessed.has(ch));
      if (won) { delSess(ctx); return ctx.reply(`🎉 ¡Ganaste! La palabra era *${s.word}*`); }
      if (s.lives <= 0) { delSess(ctx); return ctx.reply(`💀 Perdiste... la palabra era *${s.word}*`); }
      setSess(ctx, s);
      ctx.reply(`${hangmanRender(s.word, s.guessed)}\nVidas: ${'❤️'.repeat(s.lives)}`);
    },
  },
  {
    name: 'adivinanza',
    aliases: ['enigma', 'adivina'],
    category: 'juegos',
    desc: 'Adivinanza con respuesta',
    usage: '.adivinanza (nueva) · .adivinanza <respuesta>',
    execute: async (ctx) => {
      const prev = getSess(ctx);
      const arg = norm(ctx.text);
      if (prev?.type === 'riddle' && arg) {
        const ok = norm(prev.r.a) === arg || norm(prev.r.a).includes(arg) && arg.length > 3;
        delSess(ctx);
        if (ok) return ctx.reply(`✅ ¡Sí! Era: *${prev.r.a}*`);
        return ctx.reply(`❌ Era: *${prev.r.a}*`);
      }
      const r = rand(RIDDLES);
      setSess(ctx, { type: 'riddle', r });
      ctx.reply(`🧩 *Adivinanza*\n${r.q}\n\nResponde: \`${config.prefix}adivinanza <respuesta>\``);
    },
  },
];
