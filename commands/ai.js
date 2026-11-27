// commands/ai.js — chat con IA (NVIDIA NIM — la ÚNICA API key del bot, tier gratis)
// Endpoint compatible con OpenAI en integrate.api.nvidia.com
// Gratis en build.nvidia.com (sin tarjeta): ~40 peticiones/min, suficiente aquí
import { config } from '../config.js';

const NVIDIA_BASE = 'https://integrate.api.nvidia.com/v1';

async function askNvidia(question) {
  const r = await fetch(`${NVIDIA_BASE}/chat/completions`, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${config.nvidiaKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.nvidiaModel,
      messages: [
        {
          role: 'system',
          content: `Eres ${config.botName}, un asistente de WhatsApp útil, amigable y con buen humor. Respondes en español, de forma breve y clara (máx ~1500 caracteres). No uses markdown completo.`,
        },
        { role: 'user', content: question },
      ],
      max_tokens: 1200,
      temperature: 0.7,
    }),
  });
  if (r.status === 429) {
    const e = new Error('rate');
    e.code = 429;
    throw e;
  }
  if (r.status === 401) {
    throw new Error('API key inválida — revisa NVIDIA_API_KEY en .env (debe empezar con nvapi-)');
  }
  if (!r.ok) throw new Error(`NVIDIA HTTP ${r.status}`);
  const data = await r.json();
  return data.choices?.[0]?.message?.content?.trim() || '(sin respuesta)';
}

export const commands = [
  {
    name: 'ia',
    aliases: ['ai', 'chatgpt', 'ask', 'bot'],
    category: 'ia',
    desc: 'Pregúntale lo que quieras a la IA (NVIDIA gratis)',
    usage: '.ia <pregunta>',
    execute: async (ctx) => {
      const q = ctx.text;
      if (!q) return ctx.reply(`Uso: ${config.prefix}ia <pregunta>\nEj: ${config.prefix}ia ¿qué es un bot de WhatsApp?`);
      if (!config.nvidiaKey) {
        return ctx.reply(
          '🤖 *IA — NVIDIA NIM (100% gratis)*\n\n' +
          'Falta la única API key del bot:\n' +
          '1. Entra a https://build.nvidia.com (cuenta gratis, sin tarjeta)\n' +
          '2. Get API Key → copia la clave (empieza con `nvapi-`)\n' +
          '3. En el servidor: edita `.env` → `NVIDIA_API_KEY=nvapi-tuclave`\n' +
          '4. Reinicia el bot\n\n' +
          'Límite: ~40 mensajes/min — más que suficiente 👌'
        );
      }
      await ctx.react('🤖');
      try {
        const answer = await askNvidia(q);
        await ctx.reply(answer.slice(0, 4000));
        await ctx.react('✅').catch(() => {});
      } catch (err) {
        if (err?.code === 429) {
          return ctx.reply('⏳ Límite de NVIDIA alcanzado (~40/min). Intenta de nuevo en un minuto jeje');
        }
        if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
          return ctx.reply('⏱️ La IA tardó demasiado en responder, intenta otra vez.');
        }
        return ctx.reply(`⚠️ IA: ${err.message}`);
      }
    },
  },
];
