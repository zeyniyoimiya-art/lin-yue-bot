// core/registry.js — auto-carga de comandos desde commands/ (recursivo).
// Escala a 1000+ comandos: crear un archivo que exporte `commands` basta.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const commands = new Map(); // nombre -> comando
export const aliases = new Map();  // alias  -> comando

async function* walk(dir) {
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.js')) yield p;
  }
}

export async function loadCommands(dir) {
  commands.clear();
  aliases.clear();
  const errors = [];
  for await (const file of walk(dir)) {
    const rel = path.relative(dir, file);
    let mod;
    try { mod = await import(pathToFileURL(file).href); }
    catch (e) { errors.push(`${rel}: import falló — ${e.message}`); continue; }
    for (const c of mod.commands || []) {
      if (!c || typeof c.name !== 'string' || typeof c.execute !== 'function') {
        errors.push(`${rel}: comando inválido (falta name/execute)`);
        continue;
      }
      const key = c.name.toLowerCase();
      if (commands.has(key)) { errors.push(`${rel}: nombre duplicado "${key}"`); continue; }
      c.category = c.category || 'general';
      c.aliases = (c.aliases || []).map(a => String(a).toLowerCase());
      commands.set(key, c);
      for (const a of c.aliases) if (!commands.has(a) && !aliases.has(a)) aliases.set(a, c);
    }
  }
  return { count: commands.size, errors };
}

export function find(name) {
  const k = String(name || '').toLowerCase();
  return commands.get(k) || aliases.get(k) || null;
}

export function byCategory() {
  const map = new Map();
  for (const c of commands.values()) {
    if (!map.has(c.category)) map.set(c.category, []);
    map.get(c.category).push(c);
  }
  for (const arr of map.values()) arr.sort((a, b) => a.name.localeCompare(b.name));
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
