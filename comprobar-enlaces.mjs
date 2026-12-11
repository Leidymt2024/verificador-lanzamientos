#!/usr/bin/env node
// Comprueba que todos los enlaces de un lanzamiento responden y conservan la UTM.
// Uso: node comprobar-enlaces.mjs lanzamiento.json
// El JSON se obtiene con el botón "Copiar JSON para el script" del panel.
// Sale con código 1 si hay algún error, para poder usarlo en una automatización.

import { readFile } from 'node:fs/promises';

const archivo = process.argv[2] ?? 'lanzamiento.json';
const TIMEOUT_MS = 10_000;
const color = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);
const rojo = s => color(31, s), verde = s => color(32, s), amarillo = s => color(33, s);

let datos;
try {
  datos = JSON.parse(await readFile(archivo, 'utf8'));
} catch (e) {
  console.error(rojo(`No se pudo leer ${archivo}: ${e.message}`));
  process.exit(2);
}

const { nombre = '(sin nombre)', utm_campaign: campaña, enlaces = {} } = datos;
console.log(`\nLanzamiento: ${nombre}\nutm_campaign esperado: ${campaña ?? '(no indicado)'}\n`);

async function comprobar(etiqueta, url) {
  const problemas = [], avisos = [];
  if (!url) return { etiqueta, problemas: ['falta el enlace'], avisos };
  let u;
  try { u = new URL(url); } catch { return { etiqueta, url, problemas: ['URL no válida'], avisos }; }
  if (u.protocol !== 'https:') problemas.push('no usa https');
  const c = u.searchParams.get('utm_campaign');
  if (!c) avisos.push('sin utm_campaign');
  else if (campaña && c !== campaña) problemas.push(`utm_campaign «${c}» ≠ «${campaña}»`);

  const inicio = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
    const ms = Date.now() - inicio;
    if (!res.ok) problemas.push(`responde ${res.status}`);
    if (res.redirected) {
      const final = new URL(res.url);
      avisos.push(`redirige a ${final.origin}${final.pathname}`);
      if (c && final.searchParams.get('utm_campaign') !== c) problemas.push('la redirección pierde la UTM');
    }
    if (ms > 3000) avisos.push(`lenta: ${ms} ms`);
    return { etiqueta, url, estado: res.status, ms, problemas, avisos };
  } catch (e) {
    problemas.push(e.name === 'TimeoutError' ? `sin respuesta en ${TIMEOUT_MS / 1000} s` : `no se pudo conectar (${e.cause?.code ?? e.message})`);
    return { etiqueta, url, problemas, avisos };
  }
}

const resultados = await Promise.all(Object.entries(enlaces).map(([k, v]) => comprobar(k, v)));

// Dos enlaces distintos que llevan a la misma página suelen ser un copia-pega
const vistos = new Map();
for (const r of resultados) {
  if (!r.url) continue;
  try {
    const u = new URL(r.url), base = u.origin + u.pathname;
    if (vistos.has(base)) r.problemas.push(`misma página que ${vistos.get(base)}`);
    else vistos.set(base, r.etiqueta);
  } catch {}
}

let errores = 0;
for (const r of resultados) {
  const ok = r.problemas.length === 0;
  if (!ok) errores++;
  const cabecera = `${ok ? verde('✓') : rojo('✗')} ${r.etiqueta.padEnd(9)} ${r.estado ?? '---'} ${r.ms != null ? `${r.ms} ms` : ''}`;
  console.log(cabecera);
  if (r.url) console.log(`   ${r.url}`);
  r.problemas.forEach(p => console.log(rojo(`   ✗ ${p}`)));
  r.avisos.forEach(a => console.log(amarillo(`   ? ${a}`)));
}

console.log(errores
  ? rojo(`\n${errores} enlace(s) con errores. No lances todavía.\n`)
  : verde('\nTodos los enlaces responden y llevan la campaña correcta.\n'));
process.exit(errores ? 1 : 0);
