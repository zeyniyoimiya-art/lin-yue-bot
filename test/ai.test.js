import test from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCommands, find } from '../core/registry.js';
import { config } from '../config.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'commands');
await loadCommands(DIR);

const cmd = find('ia');
assert.ok(cmd, 'el comando .ia debe existir');

/** ctx falso: captura replies y reacciones */
function fakeCtx(text) {
  const replies = [];
  return {
    text,
    replies,
    isOwner: true,
    args: text.split(' '),
    reply: async (t) => { replies.push(t); return null; },
    react: async () => {},
    send: async (t) => { replies.push(t); },
    reactOk: true,
  };
}

test('ia: metadata correcta', () => {
  assert.strictEqual(cmd.name, 'ia');
  assert.strictEqual(cmd.category, 'ia');
  assert.ok(cmd.aliases.includes('ai'));
  assert.ok(cmd.usage.includes('.ia'));
});

test('ia: sin API key → mensaje de setup gratis (build.nvidia.com)', async () => {
  const old = config.nvidiaKey;
  config.nvidiaKey = '';
  try {
    const ctx = fakeCtx('hola');
    await cmd.execute(ctx);
    const msg = ctx.replies.join('\n');
    assert.match(msg, /build\.nvidia\.com/);
    assert.match(msg, /NVIDIA_API_KEY/);
    assert.match(msg, /nvapi-/);
    assert.match(msg, /gratis/i);
  } finally {
    config.nvidiaKey = old;
  }
});

test('ia: sin pregunta → muestra uso', async () => {
  const old = config.nvidiaKey;
  config.nvidiaKey = 'nvapi-test';
  try {
    const ctx = fakeCtx('');
    ctx.text = '';
    ctx.args = [];
    await cmd.execute(ctx);
    assert.match(ctx.replies.join('\n'), /Uso:|pregunta/i);
  } finally {
    config.nvidiaKey = old;
  }
});

test('ia: respuesta mock de NVIDIA → la devuelve', async () => {
  const oldKey = config.nvidiaKey;
  const oldFetch = globalThis.fetch;
  config.nvidiaKey = 'nvapi-test';
  try {
    let captured = null;
    globalThis.fetch = async (url, opts) => {
      captured = { url, opts };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { role: 'assistant', content: '¡Hola! Soy Lin Yue Bot 🤖' } }],
        }),
      };
    };
    const ctx = fakeCtx('di hola');
    await cmd.execute(ctx);

    // endpoint correcto (compatible OpenAI de NVIDIA)
    assert.match(String(captured.url), /integrate\.api\.nvidia\.com\/v1\/chat\/completions/);
    // auth con la key
    assert.strictEqual(captured.opts.headers.Authorization, 'Bearer nvapi-test');
    // payload con modelo y mensajes
    const body = JSON.parse(captured.opts.body);
    assert.strictEqual(body.model, config.nvidiaModel);
    assert.ok(Array.isArray(body.messages) && body.messages.length >= 2);
    assert.ok(body.messages.some((m) => m.role === 'user' && m.content === 'di hola'));

    // respuesta entregada
    const msg = ctx.replies.join('\n');
    assert.match(msg, /Lin Yue Bot/);
    assert.doesNotMatch(msg, /⚠️/);
  } finally {
    config.nvidiaKey = oldKey;
    globalThis.fetch = oldFetch;
  }
});

test('ia: rate limit 429 → mensaje amigable (40 RPM)', async () => {
  const oldKey = config.nvidiaKey;
  const oldFetch = globalThis.fetch;
  config.nvidiaKey = 'nvapi-test';
  try {
    globalThis.fetch = async () => ({
      ok: false,
      status: 429,
      json: async () => ({}),
      text: async () => 'rate limit',
    });
    const ctx = fakeCtx('prueba');
    await cmd.execute(ctx);
    const msg = ctx.replies.join('\n');
    assert.match(msg, /Límite|40/i);
    assert.match(msg, /minuto/i);
  } finally {
    config.nvidiaKey = oldKey;
    globalThis.fetch = oldFetch;
  }
});

test('ia: error de red → no crashea y avisa', async () => {
  const oldKey = config.nvidiaKey;
  const oldFetch = globalThis.fetch;
  config.nvidiaKey = 'nvapi-test';
  try {
    globalThis.fetch = async () => { throw new Error('network down'); };
    const ctx = fakeCtx('prueba');
    await cmd.execute(ctx);
    assert.match(ctx.replies.join('\n'), /IA|network/i);
  } finally {
    config.nvidiaKey = oldKey;
    globalThis.fetch = oldFetch;
  }
});
