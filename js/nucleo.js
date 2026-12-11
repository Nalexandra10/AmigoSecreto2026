// Núcleo compartido entre el navegador y el script de Node.
// Solo usa Web Crypto (crypto.getRandomValues y crypto.subtle), disponible en
// navegadores modernos y en Node.js 19+ (o 16+ importando node:crypto.webcrypto).

const cifra = () => globalThis.crypto;
const texto = new TextEncoder();
const lector = new TextDecoder();

// Entero aleatorio uniforme en [0, max) con muestreo por rechazo (sin sesgo de módulo).
export function enteroSeguro(max) {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new Error('max inválido');
  const limite = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  do { cifra().getRandomValues(buf); } while (buf[0] >= limite);
  return buf[0] % max;
}

// Mezcla Fisher-Yates con aleatoriedad criptográfica.
export function mezclar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = enteroSeguro(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Sorteo: devuelve [{de, para}] donde nadie se regala a sí mismo y cada persona
// da y recibe exactamente un regalo. Se mezcla hasta obtener un desarreglo
// (rechazo), lo que da una distribución uniforme sobre todos los sorteos válidos.
export function sortear(participantes) {
  if (participantes.length < 2) throw new Error('Se necesitan al menos 2 participantes');
  if (new Set(participantes).size !== participantes.length) throw new Error('Hay nombres repetidos');
  for (let intento = 0; intento < 10000; intento++) {
    const receptores = mezclar(participantes);
    if (receptores.every((r, i) => r !== participantes[i])) {
      return participantes.map((de, i) => ({ de, para: receptores[i] }));
    }
  }
  throw new Error('No se pudo generar el sorteo');
}

// Token aleatorio de 128 bits en base64url (22 caracteres).
export function nuevoToken() {
  const b = new Uint8Array(16);
  cifra().getRandomValues(b);
  return aBase64Url(b);
}

export function aBase64Url(bytes) {
  let s = '';
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deBase64Url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function sha256(cadena) {
  return new Uint8Array(await cifra().subtle.digest('SHA-256', texto.encode(cadena)));
}

// Identificador público derivado del token (no permite recuperar el token).
export async function idDeToken(token) {
  const h = await sha256('amigo-secreto-2026|id|' + token);
  return [...h.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function claveDeToken(token, uso) {
  const bruta = await sha256('amigo-secreto-2026|clave|' + token);
  return cifra().subtle.importKey('raw', bruta, 'AES-GCM', false, [uso]);
}

// Cifra {de, para} con AES-256-GCM usando una clave derivada del token.
export async function cifrarAsignacion(token, asignacion) {
  const iv = new Uint8Array(12);
  cifra().getRandomValues(iv);
  const clave = await claveDeToken(token, 'encrypt');
  const datos = await cifra().subtle.encrypt(
    { name: 'AES-GCM', iv }, clave, texto.encode(JSON.stringify(asignacion)));
  return { iv: aBase64Url(iv), datos: aBase64Url(new Uint8Array(datos)) };
}

export async function descifrarAsignacion(token, registro) {
  const clave = await claveDeToken(token, 'decrypt');
  const plano = await cifra().subtle.decrypt(
    { name: 'AES-GCM', iv: deBase64Url(registro.iv) }, clave, deBase64Url(registro.datos));
  return JSON.parse(lector.decode(plano));
}

// Arma el archivo público: solo ids opacos y datos cifrados, ordenados por id.
// Devuelve también los tokens (privados) por participante que regala.
export async function generarSorteoCifrado(participantes) {
  const asignaciones = sortear(participantes);
  const tokens = {};
  const entradas = [];
  for (const a of asignaciones) {
    const token = nuevoToken();
    tokens[a.de] = token;
    entradas.push([await idDeToken(token), await cifrarAsignacion(token, a)]);
  }
  entradas.sort(([x], [y]) => (x < y ? -1 : 1));
  return {
    publico: { version: 1, evento: 'Amigo Secreto 2026', creado: new Date().toISOString(), asignaciones: Object.fromEntries(entradas) },
    tokens,
  };
}
