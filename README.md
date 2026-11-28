# 🤖 Lin Yue Bot

Bot de WhatsApp **desde cero** — limpio, modular y preparado para crecer a **1000+ comandos**.

**Stack:** Node.js 22+ (recomendado **26 LTS**) · Baileys 7 · yt-dlp · ffmpeg

## ✨ Qué trae

| Área | Comandos |
|---|---|
| 📥 **Descargadores** | `.yt` `.yta` `.play` (YouTube) · `.tiktok` · `.ig` · `.fb` · `.tw` · `.media` (cualquier URL) |
| 🤖 **IA** | `.ia <pregunta>` (NVIDIA NIM gratis — la única API key del bot) |
| 🔍 **Buscador** | `.buscar` (DuckDuckGo) · `.wiki` · `.traducir` |
| 🎮 **Juegos** | `.trivia` `.math` `.ahorcado` `.adivinanza` `.8ball` `.rps` `.dado` `.moneda` |
| 🛠️ **Herramientas** | `.qr` `.calc` `.base64` `.clima` `.acortar` `.ip` |
| 👥 **Grupo** | `.kick` `.promote` `.demote` `.tagall` `.hidetag` `.antilink on/off` `.welcome on/off` |
<<<<<<< HEAD
| 🖼️ **Stickers** | `.s` (normal) · `.sg` (animado) · `.ss` (con audio 🔊, tope ~950 KB) · `.tov` (sticker → **video**, con audio si lo tiene) · `.toimg` |
=======
| 🖼️ **Stickers** | `.s` (normal) · `.sg` (video/GIF → **animado**, ≤16 s) · `.ss` (video → **con audio** 🔊, hasta 60 s — `SOUND_MAX_SEC` en `.env`) · `.toimg` |
>>>>>>> parent of 76de562 (.tope por ARCHIVO, no por tiempo: .ss suena todo hasta ~950KB)
| 😂 **Diversión** | `.chiste` `.frase` `.dato` `.invertir` `.mock` `.decir` |
| ⭐ **General** | `.menu` `.ping` `.owner` `.info` `.uptime` `.source` |

## 🚀 Instalación (Windows)

1. Instala **Node.js 26 LTS** → https://nodejs.org
2. Instala **yt-dlp** (para descargadores) → abre PowerShell:
   ```powershell
   winget install yt-dlp.yt-dlp
   ```
3. Copia `.env.example` a `.env` y pon tu número:
   ```env
   OWNER_NUMBER=59177102832
   NVIDIA_API_KEY=      # gratis en build.nvidia.com (única key del bot, para .ia)
   ```
4. Doble clic en **`start.bat`** — instala dependencias y arranca.
5. Escanea el QR (o vincula por código con `node index.js --phone=59177102832`).

Linux/Mac: `npm install && npm start`

## 📁 Arquitectura (escala a 1000 comandos)

```
config.js          ← configuración + .env
index.js           ← arranque
core/
  registry.js      ← auto-carga recursiva de commands/**/*.js
  router.js        ← parseo, cooldown, anti-links, ejecución
  bot.js           ← conexión Baileys (QR/pairing/reconexión/bienvenidas)
  store.js         ← JSON atómico por grupo
lib/
  download.js      ← wrapper yt-dlp con errores amigables
  media.js         ← ffmpeg: stickers, imágenes, descargas WA
  net.js           ← APIs gratis: DDG, clima, traducción, is.gd, ip
commands/          ← 1 archivo = N comandos (recursivo: subcarpetas ok)
test/              ← node --test
```

**Agregar un comando = crear un archivo:**

```js
// commands/saludo.js
export const commands = [
  {
    name: 'saludo',
    aliases: ['hola'],
    category: 'general',        // general|descargas|ia|juegos|herramientas|grupo|stickers|diversion
    desc: 'Saluda al usuario',
    usage: '.saludo',
    execute: async (ctx) => ctx.reply('👋 ¡Hola!'),
  },
];
```

Reinicia y ya está en el menú. Sin tocar nada más. 🎯

## 🧪 Tests

```bash
npm test
```

## 📡 Notas

- **Anti-links:** `.antilink on` (borra links de no-admins; el bot debe ser admin).
- **Bienvenidas:** `.welcome on`.
- **Owner:** `.owner` muestra tu número; desde tu propio número todo es owner (`fromMe`).
- Canal: https://whatsapp.com/channel/0029VaryRjl0rGiEVQJCdg1c
