import test from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCommands } from '../core/registry.js';
import { buildMenu } from '../commands/general.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'commands');

test('el menú muestra nombre, categorías y comandos clave', async () => {
  const { count } = await loadCommands(DIR);
  const m = buildMenu();
  assert.ok(m.includes('Lin Yue Bot'), 'nombre del bot');
  assert.ok(m.includes(`${count} comandos`), 'conteo de comandos');
  assert.ok(m.includes('Descargas'), 'categoría descargas');
  assert.ok(m.includes('IA'), 'categoría IA');
  assert.ok(m.includes('Juegos'), 'categoría juegos');
  assert.ok(m.includes('.yt') && m.includes('.ia') && m.includes('.trivia'), 'comandos clave');
  assert.ok(m.includes('whatsapp.com/channel/0029VaryRjl0rGiEVQJCdg1c'), 'canal del owner');
  assert.ok(m.length < 6000, `menú demasiado largo: ${m.length}`);
});
