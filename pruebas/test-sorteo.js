// Ejecutar con:  node pruebas/test-sorteo.js   (o  npm test)
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;

const { ejecutar } = await import('./casos.js');
const todoBien = await ejecutar();
process.exit(todoBien ? 0 : 1);
