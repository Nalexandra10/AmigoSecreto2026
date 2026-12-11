// Pruebas del algoritmo y del cifrado. Se ejecutan en Node (test-sorteo.js)
// o en el navegador (pruebas/index.html). No usan datos reales del sorteo.
import {
  sortear, enteroSeguro, nuevoToken, idDeToken,
  cifrarAsignacion, descifrarAsignacion, generarSorteoCifrado,
} from '../js/nucleo.js';

const PARTICIPANTES = ['Sami', 'Zomer', 'Naira', 'Nay', 'Yeyi', 'Nayla', 'Marie', 'Yusmi'];

function afirmar(cond, msg) { if (!cond) throw new Error(msg); }

function validarSorteo(lista, res) {
  afirmar(res.length === lista.length, 'cantidad de asignaciones incorrecta');
  afirmar(new Set(res.map((a) => a.de)).size === lista.length, 'alguien regala dos veces o no regala');
  afirmar(new Set(res.map((a) => a.para)).size === lista.length, 'alguien recibe dos veces o no recibe');
  for (const a of res) {
    afirmar(lista.includes(a.de) && lista.includes(a.para), 'nombre desconocido');
    afirmar(a.de !== a.para, `${a.de} se sacó a sí mismo/a`);
  }
}

export async function ejecutar(log = console.log) {
  const casos = [];
  const caso = (nombre, fn) => casos.push([nombre, fn]);

  caso('20.000 sorteos válidos: nadie se saca a sí mismo, todos dan y reciben 1', () => {
    for (let i = 0; i < 20000; i++) validarSorteo(PARTICIPANTES, sortear(PARTICIPANTES));
  });

  caso('Nay y Nayla son participantes distintos', () => {
    const res = sortear(PARTICIPANTES);
    afirmar(res.filter((a) => a.de === 'Nay').length === 1, 'Nay no regala exactamente una vez');
    afirmar(res.filter((a) => a.de === 'Nayla').length === 1, 'Nayla no regala exactamente una vez');
    afirmar(res.filter((a) => a.para === 'Nay').length === 1, 'Nay no recibe exactamente una vez');
    afirmar(res.filter((a) => a.para === 'Nayla').length === 1, 'Nayla no recibe exactamente una vez');
  });

  caso('Distribución uniforme: cada receptor posible sale ~1/7 de las veces', () => {
    const N = 14000;
    const cuenta = {};
    for (let i = 0; i < N; i++) for (const a of sortear(PARTICIPANTES)) {
      const k = a.de + '>' + a.para; cuenta[k] = (cuenta[k] || 0) + 1;
    }
    const esperado = N / 7;
    afirmar(Object.keys(cuenta).length === 8 * 7, 'faltan combinaciones posibles');
    for (const [k, v] of Object.entries(cuenta)) {
      afirmar(Math.abs(v - esperado) / esperado < 0.12, `combinación ${k} sesgada (${v} vs ${esperado})`);
    }
  });

  caso('Funciona con 2 y 3 participantes y rechaza listas inválidas', () => {
    validarSorteo(['A', 'B'], sortear(['A', 'B']));
    validarSorteo(['A', 'B', 'C'], sortear(['A', 'B', 'C']));
    let fallo = false; try { sortear(['A']); } catch { fallo = true; }
    afirmar(fallo, 'debería rechazar 1 participante');
    fallo = false; try { sortear(['A', 'B', 'A']); } catch { fallo = true; }
    afirmar(fallo, 'debería rechazar nombres repetidos');
  });

  caso('enteroSeguro siempre en rango', () => {
    for (let i = 0; i < 5000; i++) {
      const n = enteroSeguro(8);
      afirmar(Number.isInteger(n) && n >= 0 && n < 8, 'fuera de rango');
    }
  });

  caso('Tokens: 128 bits, únicos y aptos para URL', () => {
    const vistos = new Set();
    for (let i = 0; i < 2000; i++) {
      const t = nuevoToken();
      afirmar(/^[A-Za-z0-9_-]{22}$/.test(t), 'formato de token inválido');
      afirmar(!vistos.has(t), 'token repetido');
      vistos.add(t);
    }
  });

  caso('Cifrado: ida y vuelta correcta; otro token o datos alterados fallan', async () => {
    const t1 = nuevoToken(), t2 = nuevoToken();
    const reg = await cifrarAsignacion(t1, { de: 'Nay', para: 'Nayla' });
    const r = await descifrarAsignacion(t1, reg);
    afirmar(r.de === 'Nay' && r.para === 'Nayla', 'descifrado incorrecto');
    let fallo = false; try { await descifrarAsignacion(t2, reg); } catch { fallo = true; }
    afirmar(fallo, 'otro token no debería poder descifrar');
    const alterado = { ...reg, datos: reg.datos.slice(0, -2) + (reg.datos.endsWith('AA') ? 'BB' : 'AA') };
    fallo = false; try { await descifrarAsignacion(t1, alterado); } catch { fallo = true; }
    afirmar(fallo, 'datos alterados deberían rechazarse');
  });

  caso('Archivo público: sin nombres en texto plano y cada enlace ve solo lo suyo', async () => {
    const { publico, tokens } = await generarSorteoCifrado(PARTICIPANTES);
    const json = JSON.stringify(publico);
    for (const n of PARTICIPANTES) afirmar(!json.includes(n), `el archivo público contiene "${n}"`);
    for (const t of Object.values(tokens)) afirmar(!json.includes(t), 'el archivo público contiene un token');
    afirmar(Object.keys(publico.asignaciones).length === 8, 'deben ser 8 registros');
    afirmar(Object.keys(tokens).length === 8, 'deben ser 8 tokens');

    const resultado = [];
    for (const [nombre, token] of Object.entries(tokens)) {
      const id = await idDeToken(token);
      const a = await descifrarAsignacion(token, publico.asignaciones[id]);
      afirmar(a.de === nombre, `el enlace de ${nombre} muestra a otra persona`);
      // Con este token no se puede abrir ningún otro registro.
      for (const [otroId, reg] of Object.entries(publico.asignaciones)) {
        if (otroId === id) continue;
        let abre = true; try { await descifrarAsignacion(token, reg); } catch { abre = false; }
        afirmar(!abre, 'un token abrió un registro ajeno');
      }
      resultado.push(a);
    }
    validarSorteo(PARTICIPANTES, resultado);
  });

  let ok = 0;
  for (const [nombre, fn] of casos) {
    try { await fn(); ok++; log(`✔ ${nombre}`); }
    catch (e) { log(`✘ ${nombre}\n    → ${e.message}`); }
  }
  log(`\n${ok}/${casos.length} pruebas superadas`);
  return ok === casos.length;
}
