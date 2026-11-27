// lib/net.js — helpers de red: fetch JSON/text, buscador DDG, APIs gratis
export async function getJSON(url, opts = {}) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), ...opts });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export async function getText(url, opts = {}) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), ...opts });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

/** Buscador DuckDuckGo (sin API key) */
export async function search(query, limit = 5) {
  const mod = await import('duck-duck-scrape');
  const fn = mod.search || mod.default?.search;
  if (!fn) throw new Error('duck-duck-scrape no expone search()');
  const res = await fn(query);
  const rows = res?.results || [];
  return rows.slice(0, limit).map(r => ({
    title: r.title || '',
    url: r.url || '',
    snippet: r.description || '',
  }));
}

/** Traducción gratis vía MyMemory */
export async function translate(text, target = 'es', source = 'auto') {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${encodeURIComponent(source)}|${encodeURIComponent(target)}`;
  const data = await getJSON(url);
  const out = data?.responseData?.translatedText;
  if (!out) throw new Error('sin traducción');
  return out;
}

/** Clima gratis vía Open-Meteo (sin key) */
export async function weather(city) {
  const geo = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`);
  const place = geo?.results?.[0];
  if (!place) throw new Error('ciudad no encontrada');
  const w = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`);
  const c = w.current;
  return {
    place: `${place.name}${place.country ? ', ' + place.country : ''}`,
    temp: c.temperature_2m,
    feels: c.apparent_temperature ?? c.temperature_2m,
    hum: c.relative_humidity_2m,
    wind: c.wind_speed_10m,
    code: c.weather_code,
  };
}

const WMO = {
  0: '☀️ despejado', 1: '🌤️ mayormente despejado', 2: '⛅ parcialmente nublado', 3: '☁️ nublado',
  45: '🌫️ niebla', 48: '🌫️ niebla con escarcha',
  51: '🌦️ llovizna ligera', 53: '🌦️ llovizna', 55: '🌧️ llovizna fuerte',
  61: '🌧️ lluvia ligera', 63: '🌧️ lluvia', 65: '🌧️ lluvia fuerte',
  71: '🌨️ nieve ligera', 73: '🌨️ nieve', 75: '❄️ nieve fuerte',
  80: '🌦️ chubascos', 81: '🌧️ chubascos fuertes', 82: '⛈️ chubascos violentos',
  95: '⛈️ tormenta', 96: '⛈️ tormenta con granizo', 99: '⛈️ tormenta fuerte',
};

export function weatherText(w) {
  return `🌤️ *Clima en ${w.place}*
🌡️ ${w.temp}°C (sensación ${w.feels}°C)
💧 Humedad ${w.hum}%
💨 Viento ${w.wind} km/h
${WMO[w.code] || '—'}`;
}

/** Acortar URL gratis vía is.gd */
export async function shorten(url) {
  const data = await getJSON(`https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`);
  if (!data?.shorturl) throw new Error('is.gd no respondió');
  return data.shorturl;
}

/** Info de IP vía ipwho.is (sin key) */
export async function ipInfo(ip = '') {
  const data = await getJSON(`https://ipwho.is/${encodeURIComponent(ip)}`);
  if (data?.success === false) throw new Error(data?.message || 'IP inválida');
  return data;
}
