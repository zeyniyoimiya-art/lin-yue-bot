import test from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCommands, commands, find, byCategory } from '../core/registry.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'commands');

test('carga todos los comandos sin errores', async () => {
  const { count, errors } = await loadCommands(DIR);
  assert.deepStrictEqual(errors, [], `errores de carga: ${errors.join(' | ')}`);
  assert.ok(count >= 45, `esperaba >=45 comandos, cargué ${count}`);
});

test('sin nombres duplicados y los alias resuelven', async () => {
  await loadCommands(DIR);
  assert.ok(find('menu'), 'menu existe');
  assert.strictEqual(find('help')?.name, 'menu', 'alias help → menu');
  assert.strictEqual(find('yta')?.name, 'yta');
  assert.strictEqual(find('song')?.name, 'yta', 'alias song → yta');
  assert.strictEqual(find('no-existe-xyz'), null);
  assert.strictEqual(find(''), null);
});

test('cada comando tiene desc, categoría válida y execute', async () => {
  await loadCommands(DIR);
  const cats = new Set(['general', 'descargas', 'ia', 'juegos', 'herramientas', 'grupo', 'stickers', 'diversion']);
  for (const c of commands.values()) {
    assert.equal(typeof c.execute, 'function', `${c.name}: execute`);
    assert.ok(c.desc && c.desc.length > 2, `${c.name}: falta desc`);
    assert.ok(cats.has(c.category), `${c.name}: categoría "${c.category}" no reconocida`);
  }
  assert.ok(byCategory().length >= 6, 'al menos 6 categorías');
});

test('cobertura de las áreas pedidas', async () => {
  await loadCommands(DIR);
  const has = (n) => find(n) !== null;
  // descargadores
  assert.ok(has('yt') && has('yta') && has('play') && has('tiktok') && has('ig'));
  // IA
  assert.ok(has('ia'));
  // juegos
  assert.ok(has('trivia') && has('math') && has('8ball') && has('ahorcado'));
  // buscador
  assert.ok(has('buscar') && has('wiki'));
  // grupo + stickers + varios
  assert.ok(has('kick') && has('antilink') && has('s') && has('toimg') && has('clima') && has('qr'));
});
