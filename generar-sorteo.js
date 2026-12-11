#!/usr/bin/env node
// Script local: genera el sorteo UNA sola vez y los 8 enlaces privados.
// Nunca muestra en consola a quién le toca regalar cada persona.
//
// Uso:
//   node generar-sorteo.js --url https://USUARIO.github.io/AmigoSecreto2026/
//   node generar-sorteo.js --solo-enlaces --url <nueva-url>   (rehace los enlaces, NO el sorteo)
//   node generar-sorteo.js --forzar --url <url>               (repite el sorteo: invalida los enlaces anteriores)

import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const { generarSorteoCifrado } = await import('./js/nucleo.js');

export const PARTICIPANTES = ['Sami', 'Zomer', 'Naira', 'Nay', 'Yeyi', 'Nayla', 'Marie', 'Yusmi'];

const raiz = dirname(fileURLToPath(import.meta.url));
const ARCHIVO_PUBLICO = join(raiz, 'data', 'sorteo.json');
const CARPETA_PRIVADA = join(raiz, 'privado');
const ARCHIVO_TOKENS = join(CARPETA_PRIVADA, 'tokens.json');
const ARCHIVO_ENLACES = join(CARPETA_PRIVADA, 'enlaces.txt');

const existe = (ruta) => access(ruta).then(() => true, () => false);

function leerArgs(argv) {
  const args = { forzar: false, soloEnlaces: false, url: '' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--forzar') args.forzar = true;
    else if (argv[i] === '--solo-enlaces') args.soloEnlaces = true;
    else if (argv[i] === '--url') args.url = argv[++i] || '';
  }
  return args;
}

function normalizarUrl(url) {
  const u = new URL(url); // lanza error si no es válida
  u.hash = '';
  u.search = '';
  if (!u.pathname.endsWith('/') && !u.pathname.endsWith('.html')) u.pathname += '/';
  return u.toString();
}

function textoEnlaces(base, tokens) {
  const lineas = [
    'AMIGO SECRETO 2026 - ENLACES PRIVADOS',
    '======================================',
    'Enviá a cada persona SOLO su enlace (por WhatsApp, en chat individual).',
    'Este archivo no contiene las asignaciones, pero cada enlace permite verlas: no lo compartas ni lo subas a GitHub.',
    '',
  ];
  for (const nombre of PARTICIPANTES) {
    const enlace = `${base}#t=${tokens[nombre]}`;
    const mensaje = `🎄 ¡Hola ${nombre}! Ya está listo el Amigo Secreto 2026 🎁\nAbrí tu enlace privado para descubrir a quién le regalás:\n${enlace}\n🤫 ¡No le cuentes a nadie!`;
    lineas.push(`--- ${nombre} ---`);
    lineas.push(`Enlace: ${enlace}`);
    lineas.push(`WhatsApp (elegí el contacto de ${nombre}): https://wa.me/?text=${encodeURIComponent(mensaje)}`);
    lineas.push('Mensaje para copiar:');
    lineas.push(mensaje);
    lineas.push('');
  }
  return lineas.join('\n');
}

async function main() {
  const args = leerArgs(process.argv.slice(2));
  if (!args.url) {
    console.error('Falta --url. Ejemplo:\n  node generar-sorteo.js --url https://USUARIO.github.io/AmigoSecreto2026/');
    process.exit(1);
  }
  const base = normalizarUrl(args.url);
  await mkdir(CARPETA_PRIVADA, { recursive: true });

  if (args.soloEnlaces) {
    if (!(await existe(ARCHIVO_TOKENS))) {
      console.error('No hay un sorteo previo (falta privado/tokens.json).');
      process.exit(1);
    }
    const tokens = JSON.parse(await readFile(ARCHIVO_TOKENS, 'utf8'));
    await writeFile(ARCHIVO_ENLACES, textoEnlaces(base, tokens), 'utf8');
    console.log('✔ Enlaces regenerados con la nueva URL (el sorteo NO cambió).');
    console.log(`  Archivo: ${ARCHIVO_ENLACES}`);
    return;
  }

  if ((await existe(ARCHIVO_PUBLICO)) && !args.forzar) {
    console.error('⚠ Ya existe un sorteo (data/sorteo.json). No se repite automáticamente.');
    console.error('  Para rehacer solo los enlaces:  node generar-sorteo.js --solo-enlaces --url <url>');
    console.error('  Para repetir el sorteo (invalida los enlaces enviados): agregá --forzar');
    process.exit(1);
  }

  const { publico, tokens } = await generarSorteoCifrado(PARTICIPANTES);
  await mkdir(dirname(ARCHIVO_PUBLICO), { recursive: true });
  await writeFile(ARCHIVO_PUBLICO, JSON.stringify(publico, null, 2) + '\n', 'utf8');
  await writeFile(ARCHIVO_TOKENS, JSON.stringify(tokens, null, 2) + '\n', 'utf8');
  await writeFile(ARCHIVO_ENLACES, textoEnlaces(base, tokens), 'utf8');

  console.log(`✔ Sorteo realizado para ${PARTICIPANTES.length} participantes (resultado cifrado, nadie lo vio).`);
  console.log(`  Público (subir a GitHub): data/sorteo.json`);
  console.log(`  Privado (NO subir):       privado/enlaces.txt y privado/tokens.json`);
}

// Ejecutar solo si se llama directamente (no al importarlo desde las pruebas).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
}
