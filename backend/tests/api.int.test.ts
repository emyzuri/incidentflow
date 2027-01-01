import { it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import pg from 'pg';
import { readFileSync } from 'node:fs';
import { crearApp } from '../src/app';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = crearApp(db, 'secreto-de-prueba');
let token = '', id = 0;
const auth = () => ({ Authorization: 'Bearer ' + token });
const cred = { nombre: 'Ana', email: 'ana@test.com', password: 'Clave12345' };

beforeAll(async () => {
  // Borra el esquema: usar solo con la base de pruebas
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await db.query(readFileSync('db/001_schema.sql', 'utf8'));
});
afterAll(() => db.end());

it('CP-I01 registra y guarda hash', async () => {
  expect((await request(app).post('/api/registro').send(cred)).status).toBe(201);
  expect((await db.query('SELECT password_hash FROM usuarios')).rows[0].password_hash).not.toBe(cred.password);
});
it('CP-I02 inicia sesión', async () => {
  token = (await request(app).post('/api/login').send(cred)).body.token;
  expect(token).toBeTruthy();
});
it('CP-I03 crea y consulta una incidencia persistida', async () => {
  id = (await request(app).post('/api/incidencias').set(auth()).send({ titulo: 'VPN caída', prioridad: 'alta' })).body.id;
  expect((await request(app).get(`/api/incidencias/${id}`).set(auth())).body.titulo).toBe('VPN caída');
});
it('CP-I04 cambia estado y guarda historial', async () => {
  await request(app).put(`/api/incidencias/${id}/estado`).set(auth()).send({ estado: 'en_proceso' }).expect(200);
  const h = (await request(app).get(`/api/incidencias/${id}/historial`).set(auth())).body;
  expect(h).toHaveLength(2);
  expect(h.map((c: { detalle: string }) => c.detalle)).toContain('Incidencia creada');
});
it('CP-I05 usuario sin rol admin no elimina', async () =>
  {
    await request(app).delete(`/api/incidencias/${id}`).set(auth()).expect(403);
    await request(app).get(`/api/incidencias/${id}`).set(auth()).expect(200);
  });
it('CP-I06 muestra perfil autenticado y permite actualizar nombre', async () => {
  expect((await request(app).get('/api/perfil').set(auth()).expect(200)).body.email).toBe(cred.email);
  expect((await request(app).patch('/api/perfil').set(auth()).send({ nombre: 'Ana María' }).expect(200)).body.nombre).toBe('Ana María');
});
it('CP-S03 actividad registra la creación y cambios', async () => {
  const r = await request(app).get('/api/actividad').set(auth()).expect(200);
  expect(r.body.map((a: { detalle: string }) => a.detalle)).toContain('Incidencia creada');
  const fechas = r.body.map((a: { fecha: string }) => Date.parse(a.fecha));
  expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
});
it('CP-N05 rechaza un nombre de perfil vacío', async () => {
  await request(app).patch('/api/perfil').set(auth()).send({ nombre: ' ' }).expect(400);
  expect((await request(app).get('/api/perfil').set(auth())).body.nombre).toBe('Ana María');
});
it('CP-S05 rechaza registro duplicado', async () => {
  await request(app).post('/api/registro').send(cred).expect(409);
});
it('CP-N06 rechaza la creación de incidencia sin título', async () => {
  const contar = async () => (await db.query('SELECT count(*)::int AS n FROM incidencias')).rows[0].n;
  const antes = await contar();
  await request(app).post('/api/incidencias').set(auth()).send({ titulo: ' ', prioridad: 'alta' }).expect(400);
  expect(await contar()).toBe(antes);
});
it('CP-S06 filtros entrega resultados de la prioridad solicitada', async () => {
  const r = await request(app).get('/api/incidencias?prioridad=alta').set(auth()).expect(200);
  expect(r.body.every((i: { prioridad: string }) => i.prioridad === 'alta')).toBe(true);
});
it('CP-S04 solo un administrador puede ver administración de usuarios', async () => {
  await request(app).get('/api/admin/usuarios').set(auth()).expect(403);
});
it('CP-I07 administrador consulta usuarios y actualiza roles sin poder degradarse', async () => {
  const second = { nombre: 'Luis', email: 'luis@test.com', password: 'Clave12345' };
  await request(app).post('/api/registro').send(second).expect(201);
  await db.query("UPDATE usuarios SET rol='admin' WHERE email=$1", [cred.email]);
  const users = (await request(app).get('/api/admin/usuarios').set(auth()).expect(200)).body;
  const luis = users.find((u: { email: string }) => u.email === second.email);
  expect(luis).toBeTruthy();
  await request(app).patch(`/api/admin/usuarios/${luis.id}`).set(auth()).send({ rol: 'admin' }).expect(200);
  await request(app).patch(`/api/admin/usuarios/${users.find((u: { email: string }) => u.email === cred.email).id}`)
    .set(auth()).send({ rol: 'usuario' }).expect(400);
  await request(app).patch('/api/admin/usuarios/9999').set(auth()).send({ rol: 'usuario' }).expect(404);
  await db.query("UPDATE usuarios SET rol='usuario' WHERE email=$1", [cred.email]);
});
it('CP-I08 administrador crea y edita usuarios, con validación de correo y rol propio', async () => {
  await db.query("UPDATE usuarios SET rol='admin' WHERE email=$1", [cred.email]);
  const nuevo = { nombre: 'Demo CRUD', email: 'crud@test.com', password: 'Clave12345', rol: 'usuario' };
  const creado = (await request(app).post('/api/admin/usuarios').set(auth()).send(nuevo).expect(201)).body;
  expect(creado.activo).toBe(true);
  const actualizado = (await request(app).patch(`/api/admin/usuarios/${creado.id}`).set(auth())
    .send({ nombre: 'Demo actualizado', email: 'crud-editado@test.com', rol: 'admin' }).expect(200)).body;
  expect(actualizado).toMatchObject({ nombre: 'Demo actualizado', email: 'crud-editado@test.com', rol: 'admin' });
  await request(app).post('/api/admin/usuarios').set(auth())
    .send({ ...nuevo, email: 'CRUD-EDITADO@test.com' }).expect(409);
  await request(app).patch(`/api/admin/usuarios/${creado.id}`).set(auth())
    .send({ email: 'luis@test.com' }).expect(409);
  const admin = (await request(app).get('/api/admin/usuarios').set(auth()).expect(200)).body;
  const yo = admin.find((u: { email: string }) => u.email === cred.email);
  await request(app).patch(`/api/admin/usuarios/${yo.id}`).set(auth()).send({ rol: 'usuario' }).expect(400);
  await request(app).delete(`/api/admin/usuarios/${yo.id}`).set(auth()).expect(400);
});
it('CP-I09 desactivar usuario revoca sesiones y conserva incidencias e historial', async () => {
  await db.query("UPDATE usuarios SET rol='admin' WHERE email=$1", [cred.email]);
  const luis = (await db.query('SELECT id FROM usuarios WHERE email=$1', ['luis@test.com'])).rows[0];
  const issue = (await request(app).post('/api/incidencias').set(auth())
    .send({ titulo: 'Incidencia asignada a Luis', prioridad: 'media' }).expect(201)).body;
  await request(app).put(`/api/incidencias/${issue.id}/responsable`).set(auth())
    .send({ responsableId: luis.id }).expect(204);
  const tokenLuis = (await request(app).post('/api/login')
    .send({ email: 'luis@test.com', password: 'Clave12345' }).expect(200)).body.token;
  const desactivado = (await request(app).delete(`/api/admin/usuarios/${luis.id}`).set(auth()).expect(200)).body;
  expect(desactivado.activo).toBe(false);
  await request(app).get('/api/incidencias').set({ Authorization: `Bearer ${tokenLuis}` }).expect(401);
  await request(app).post('/api/login').send({ email: 'luis@test.com', password: 'Clave12345' }).expect(401);
  expect((await request(app).get(`/api/incidencias/${issue.id}`).set(auth()).expect(200)).body.responsableId).toBe(luis.id);
  expect((await request(app).get(`/api/incidencias/${issue.id}/historial`).set(auth()).expect(200)).body.length).toBeGreaterThan(1);
  await request(app).patch(`/api/admin/usuarios/${luis.id}`).set(auth()).send({ activo: true }).expect(200);
  await request(app).post('/api/login').send({ email: 'luis@test.com', password: 'Clave12345' }).expect(200);
});
it('CP-I10 editar solo la descripción queda registrado en el historial', async () => {
  const { body: { id: n } } = await request(app).post('/api/incidencias').set(auth())
    .send({ titulo: 'Impresora', prioridad: 'baja', descripcion: 'No enciende' }).expect(201);
  await request(app).patch(`/api/incidencias/${n}`).set(auth()).send({ descripcion: 'Atasco de papel' }).expect(200);
  const h = (await request(app).get(`/api/incidencias/${n}/historial`).set(auth()).expect(200)).body;
  expect(h.at(-1).detalle).toBe('Edición: descripción "No enciende" → "Atasco de papel"');
});
it('CP-N08 no se asigna una incidencia a un usuario desactivado', async () => {
  const luis = (await db.query('SELECT id FROM usuarios WHERE email=$1', ['luis@test.com'])).rows[0];
  const ruta = `/api/incidencias/${id}/responsable`;
  await request(app).delete(`/api/admin/usuarios/${luis.id}`).set(auth()).expect(200);
  const r = await request(app).put(ruta).set(auth()).send({ responsableId: luis.id }).expect(400);
  expect(r.body.error).toContain('desactivado');
  expect((await request(app).get(`/api/incidencias/${id}`).set(auth())).body.responsableId).toBeUndefined();
  await request(app).patch(`/api/admin/usuarios/${luis.id}`).set(auth()).send({ activo: true }).expect(200);
  await request(app).put(ruta).set(auth()).send({ responsableId: luis.id }).expect(204);
});
it('CP-N09 los filtros no válidos responden 400 y los vacíos se ignoran', async () => {
  for (const q of ['estado=foo', 'prioridad=urgente', 'estado=pendiente&estado=cerrada', 'responsableId=abc'])
    await request(app).get(`/api/incidencias?${q}`).set(auth()).expect(400);
  expect((await request(app).get('/api/incidencias?estado=&prioridad=').set(auth()).expect(200)).body.length).toBeGreaterThan(0);
});
it('CP-S01 /health responde', async () => { await request(app).get('/health').expect(200); });
it('CP-S02 cerrar sesión invalida el token', async () => {
  await request(app).post('/api/logout').set(auth()).expect(204);
  await request(app).get('/api/incidencias').set(auth()).expect(401);
});
