// commands/fun.js — cosas para reír
import { config } from '../config.js';

const JOKES = [
  '¿Por qué el programador confunde Halloween con Navidad? Porque OCT 31 == DEC 25 🎃',
  'Un byte se encuentra con otro y le pregunta: ¿estás bien? — No, estoy overflow.',
  '¿Cuántos programadores hacen falta para cambiar una bombilla? Ninguno, es un problema de hardware.',
  'Yo no procrastino, yo hago investigación en tiempo real. 🕵️',
  'Mi WIFI me dice que está conectado, pero mi vida dice que no. 📶',
  'El algoritmo fue a terapia: tenía muchos problemas de relación. 😅',
  'Le pido a la IA que me dé una idea de negocio y me dice: "empieza vendiendo tus ideas". 🤖',
  '¿Qué le dice un bit a otro? Nada, solo lo saluda. 👋',
  'Compré un libro sobre anti-gravedad: no puedo dejar de leerlo. 📚',
  'Mi debugger favorito es el print(). No juzgues. 🐛',
];

const FACTS = [
  '🐙 Los pulpos tienen tres corazones 💙',
  '🍯 La miel nunca se pudre — se encontró miel comestible de 3000 años.',
  '🍌 Las bananas son bayas, pero las fresas no. 🍓',
  '🧠 Tu cerebro usa ~20% de tu energía aunque pese solo 2% de ti.',
  '🌍 El día más corto del planeta dura ~10 horas (planeta Venus rotación lenta... ¡al revés! en Venus un día dura más que un año).',
  '🐧 Los pingüinos proponen matrimonio con una piedra.',
  '🌙 La Luna se aleja ~3.8 cm de la Tierra cada año.',
  '💧 El agua caliente puede congelarse más rápido que la frida (efecto Mpemba).',
  '🦑 El calamar tiene tres corazones y sangre azul.',
  '⚡ Un rayo es 5 veces más caliente que la superficie del Sol.',
];

const PHRASES = [
  '“El éxito es la suma de pequeños esfuerzos, repetidos día tras día.” 💪',
  '“No esperes el momento perfecto, toma el momento y hazlo perfecto.” ✨',
  '“Cae siete veces, levántate ocho.” 🧗',
  '“El único modo de hacer un gran trabajo es amar lo que haces.” ❤️',
  '“Las estrellas no se ven a menos que haya oscuridad.” 🌟',
  '“Progreso, no perfección.” 🎯',
  '“Hazlo hoy, porque el futuro no se ha decidido aún.” 🔥',
];

const rand = a => a[Math.floor(Math.random() * a.length)];

export const commands = [
  {
    name: 'chiste',
    aliases: ['joke', 'broma'],
    category: 'diversion',
    desc: 'Un chiste de programador',
    usage: '.chiste',
    execute: async (ctx) => ctx.reply(`😂 ${rand(JOKES)}`),
  },
  {
    name: 'frase',
    aliases: ['quote', 'motivacion'],
    category: 'diversion',
    desc: 'Frase motivacional',
    usage: '.frase',
    execute: async (ctx) => ctx.reply(rand(PHRASES)),
  },
  {
    name: 'dato',
    aliases: ['fact', 'curiosidad'],
    category: 'diversion',
    desc: 'Dato curioso al azar',
    usage: '.dato',
    execute: async (ctx) => ctx.reply(`🧠 ${rand(FACTS)}`),
  },
  {
    name: 'invertir',
    aliases: ['reverse', 'alreves'],
    category: 'diversion',
    desc: 'Invierte tu texto',
    usage: '.invertir <texto>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}invertir <texto>`);
      ctx.reply(`🔁 ${[...ctx.text].reverse().join('')}`);
    },
  },
  {
    name: 'mock',
    aliases: ['burla', 'sarcasmo'],
    category: 'diversion',
    desc: 'tExTo En BoRrAdOrA',
    usage: '.mock <texto>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}mock <texto>`);
      const out = [...ctx.text].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('');
      ctx.reply(out);
    },
  },
  {
    name: 'decir',
    aliases: ['say', 'repetir'],
    category: 'diversion',
    desc: 'Repite tu texto',
    usage: '.decir <texto>',
    execute: async (ctx) => {
      if (!ctx.text) return ctx.reply(`Uso: ${config.prefix}decir <texto>`);
      ctx.reply(ctx.text);
    },
  },
];
