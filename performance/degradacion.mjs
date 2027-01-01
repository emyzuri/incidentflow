// Busca el punto de degradación de GET /api/incidencias subiendo los usuarios por niveles.
// Complementa a JMeter (performance/run.sh): mismo patrón (1 s de pausa por usuario), un solo
// inicio de sesión para no medir bcrypt, y sin dependencias externas.
//
// Uso: BASE=http://127.0.0.1:3001 EMAIL=... CLAVE=... node performance/degradacion.mjs [20,60,100] [segundos]
import http from 'node:http';

const base = process.env.BASE ?? 'http://127.0.0.1:3001';
const niveles = (process.argv[2] ?? '20,60,100,200,400').split(',').map(Number);
const segundos = Number(process.argv[3] ?? 30);
const pausa = ms => new Promise(r => setTimeout(r, ms));

function pedir(ruta, { metodo = 'GET', cuerpo, token, agente } = {}) {
  return new Promise(resolver => {
    const t = performance.now();
    const fin = (estado, texto = '', bytes = 0) => resolver({ estado, texto, bytes, ms: performance.now() - t });
    const r = http.request(base + ruta, { method: metodo, agent: agente, timeout: 30000,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } }, res => {
      let bytes = 0; const partes = [];
      res.on('data', d => { bytes += d.length; if (cuerpo) partes.push(d); });
      res.on('end', () => fin(res.statusCode, Buffer.concat(partes).toString(), bytes));
      res.on('error', () => fin(0));
    });
    r.on('timeout', () => r.destroy());
    r.on('error', () => fin(0));
    r.end(cuerpo && JSON.stringify(cuerpo));
  });
}

const login = await pedir('/api/login', { metodo: 'POST', cuerpo: { email: process.env.EMAIL, password: process.env.CLAVE } });
if (login.estado !== 200) { console.error(`ERROR: inicio de sesión HTTP ${login.estado}`); process.exit(2); }
const { token } = JSON.parse(login.texto);

console.log('usuarios | muestras | errores | prom ms | p95 ms | p99 ms | máx ms | req/s | KB/resp | RNF02');
for (const usuarios of niveles) {
  const agente = new http.Agent({ keepAlive: true, maxSockets: usuarios });
  const ms = []; let errores = 0, bytes = 0;
  const inicio = performance.now(), limite = inicio + segundos * 1000;
  await Promise.all(Array.from({ length: usuarios }, async (_, n) => {
    await pausa((n / usuarios) * 1000); // reparte la entrada en 1 s
    while (performance.now() < limite) {
      const r = await pedir('/api/incidencias', { token, agente });
      ms.push(r.ms); bytes = r.bytes || bytes;
      if (r.estado !== 200) errores++;
      await pausa(1000);
    }
  }));
  const total = (performance.now() - inicio) / 1000;
  agente.destroy();
  ms.sort((a, b) => a - b);
  const p = q => ms[Math.min(ms.length - 1, Math.floor(q * ms.length))].toFixed(0);
  const prom = ms.reduce((a, b) => a + b, 0) / ms.length;
  console.log([usuarios, ms.length, errores, prom.toFixed(1), p(0.95), p(0.99), p(1), (ms.length / total).toFixed(1),
    (bytes / 1024).toFixed(1), p(0.95) < 2000 && !errores ? 'cumple' : 'NO cumple'].join(' | '));
}
