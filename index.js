#!/usr/bin/env node
// index.js — Lin Yue Bot: carga comandos y arranca
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { config, COMMANDS_DIR } from './config.js';
import { loadCommands } from './core/registry.js';
import { startBot } from './core/bot.js';

const phoneArg = process.argv.find(a => a.startsWith('--phone='))?.split('=')[1] || '';

// versión + commit para saber qué build está corriendo (git pull verificado)
const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const git = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' });
const build = git.status === 0 && git.stdout?.trim() ? ` · ${git.stdout.trim()}` : '';

console.log(`\n══════════════════════════════`);
console.log(`  ${config.botName} v${pkg.version}${build}`);
console.log(`  prefix: ${config.prefix} · node ${process.version}`);
console.log(`══════════════════════════════`);

const { count, errors } = await loadCommands(COMMANDS_DIR);
console.log(`📦 ${count} comandos cargados desde commands/`);
if (errors.length) {
  console.log('⚠️ problemas al cargar:');
  for (const e of errors) console.log(`   - ${e}`);
}
if (!config.nvidiaKey) {
  console.log('ℹ️  Sin NVIDIA_API_KEY: .ia pedirá configurarla en .env (gratis en build.nvidia.com)');
}

await startBot({ phone: phoneArg.replace(/\D/g, '') });
