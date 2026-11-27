// commands/ia.js — chat con IA (Groq gratis)
import { config } from '../config.js';

async function askGroq(question, history = []) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${config.groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.groqModel,
      messages: [
        {
          role: 'system',
          content: `Eres ${config.botName}, un asistente de WhatsApp útil, amigable y con buen humor. Respondes en español, de forma breve y clara (máx ~1500 caracteres). No uses markdown completo.`,
        },
        ...history,
        { role: 'user', content: question },
      ],
      max_tokens: 1200,
      temperature: 0.7,
    }),
  });
  if (r.status === 401) throw new Error('API key inválida — revisa GROQ_API_KEY en .env');
  if (!r.ok) throw new Error(`Groq HTTP ${r.status}`);
  const data = await r.json();
  return data.choices?.[0]?.message?.content?.trim() || '(sin respuesta)';
}

export const commands = [
  {
    name: 'ia',
    aliases: ['ai', 'chatgpt', 'ask', 'bot'],
    category: 'ia',
    desc: 'Pregúntale lo que quieras a la IA',
    usage: '.ia <pregunta>',
    execute: async (ctx) => {
      const q = ctx.text;
      if (!q) return ctx.reply(`Uso: ${config.prefix}ia <pregunta>\nEj: ${config.prefix}ia ¿qué es un agotador de WhatsApp?`);
      if (!config.groqKey) {
        return ctx.reply(
          '🤖 *Falta configurar la IA*\n\n' +
          '1. Consigue una API key gratis en https://console.groq.com\n' +
          '2. Copia `.env.example` a `.env`\n' +
          '3. Pega la key en `GROQ_API_KEY=`\n' +
          '4. Reinicia el bot'
        );
      }
      await ctx.react('🤖');
      const answer = await askGroq(q);
      await ctx.reply(answer.slice(0, 4000));
    },
  },
];
