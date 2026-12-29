import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Incidencia, ReglaError } from './incidencia.js';
import { GestorIncidencias } from './gestor.js';
import { RepositorioPg } from './repositorio.js';
const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const opcional = (v) => (v === undefined ? undefined : texto(v));
const emailValido = (v) => v.length <= 150 && /^\S+@\S+\.\S+$/.test(v);
const idDe = (v) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 2147483647)
        throw new ReglaError('Identificador no válido');
    return n;
};
export function crearApp(db, secreto) {
    const app = express();
    const repo = new RepositorioPg(db);
    const gestor = new GestorIncidencias(repo);
    app.use(express.json());
    app.use((req, res, next) => {
        const t = Date.now();
        res.on('finish', () => console.log(JSON.stringify({ metodo: req.method, ruta: req.path, estado: res.statusCode, ms: Date.now() - t })));
        next();
    });
    app.get('/health', async (_req, res) => {
        try {
            await db.query('SELECT 1');
            res.json({ estado: 'ok' });
        }
        catch {
            res.status(503).json({ estado: 'sin base de datos' });
        }
    });
    // RF01 y RF02
    app.post('/api/registro', async (req, res) => {
        const nombre = texto(req.body?.nombre), email = texto(req.body?.email).toLowerCase(), clave = texto(req.body?.password);
        if (!nombre || nombre.length > 100 || !emailValido(email) || clave.length < 8 || clave.length > 72)
            throw new ReglaError('Datos de registro no válidos (contraseña de 8 a 72 caracteres)');
        const r = await db.query('INSERT INTO usuarios(nombre,email,password_hash) VALUES($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id,nombre,email,rol', [nombre, email, await bcrypt.hash(clave, 10)]);
        if (!r.rowCount)
            return void res.status(409).json({ error: 'El correo ya está registrado' });
        res.status(201).json(r.rows[0]);
    });
    app.post('/api/login', async (req, res) => {
        const { rows: [u] } = await db.query('SELECT * FROM usuarios WHERE email=$1 AND activo=TRUE', [texto(req.body?.email).toLowerCase()]);
        if (!u || !(await bcrypt.compare(texto(req.body?.password), u.password_hash)))
            return void res.status(401).json({ error: 'Credenciales incorrectas' });
        res.json({ token: jwt.sign({ id: u.id, version: u.version }, secreto, { expiresIn: '2h' }), rol: u.rol, nombre: u.nombre });
    });
    app.use('/api', async (req, res, next) => {
        try {
            const p = jwt.verify(req.headers.authorization?.slice(7) ?? '', secreto);
            const { rows: [u] } = await db.query('SELECT id,rol FROM usuarios WHERE id=$1 AND version=$2 AND activo=TRUE', [p.id, p.version]);
            if (!u)
                throw new Error();
            req.u = u;
            next();
        }
        catch {
            res.status(401).json({ error: 'No autenticado' });
        }
    });
    const soloAdmin = (req, res, next) => {
        if (req.u?.rol !== 'admin')
            return void res.status(403).json({ error: 'Solo un administrador puede realizar esta acción' });
        next();
    };
    app.post('/api/logout', async (req, res) => {
        await db.query('UPDATE usuarios SET version=version+1 WHERE id=$1', [req.u.id]);
        res.status(204).end();
    });
    app.get('/api/perfil', async (req, res) => {
        const { rows: [u] } = await db.query('SELECT id,nombre,email,rol FROM usuarios WHERE id=$1', [req.u.id]);
        res.json(u);
    });
    app.patch('/api/perfil', async (req, res) => {
        const nombre = texto(req.body?.nombre);
        if (!nombre || nombre.length > 100)
            throw new ReglaError('El nombre debe tener entre 1 y 100 caracteres');
        const { rows: [u] } = await db.query('UPDATE usuarios SET nombre=$2 WHERE id=$1 RETURNING id,nombre,email,rol', [req.u.id, nombre]);
        res.json(u);
    });
    app.get('/api/usuarios', async (_req, res) => {
        res.json((await db.query('SELECT id,nombre,rol,activo FROM usuarios ORDER BY nombre')).rows);
    });
    app.get('/api/admin/usuarios', soloAdmin, async (_req, res) => {
        res.json((await db.query('SELECT id,nombre,email,rol,activo FROM usuarios ORDER BY nombre')).rows);
    });
    app.post('/api/admin/usuarios', soloAdmin, async (req, res) => {
        const nombre = texto(req.body?.nombre), email = texto(req.body?.email).toLowerCase();
        const clave = texto(req.body?.password), rol = req.body?.rol ?? 'usuario';
        if (!nombre || nombre.length > 100 || !emailValido(email) || clave.length < 8 || clave.length > 72 ||
            (rol !== 'admin' && rol !== 'usuario'))
            throw new ReglaError('Datos de usuario no válidos');
        const { rows: [u] } = await db.query('INSERT INTO usuarios(nombre,email,password_hash,rol) VALUES($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING id,nombre,email,rol,activo', [nombre, email, await bcrypt.hash(clave, 10), rol]);
        if (!u)
            return void res.status(409).json({ error: 'El correo ya está registrado' });
        res.status(201).json(u);
    });
    app.patch('/api/admin/usuarios/:id', soloAdmin, async (req, res) => {
        const id = idDe(req.params.id), b = req.body ?? {};
        const set = [], values = [id];
        let invalidarSesiones = false;
        const agregar = (columna, valor) => {
            values.push(valor);
            set.push(`${columna}=$${values.length}`);
        };
        if (b.nombre !== undefined) {
            const nombre = texto(b.nombre);
            if (!nombre || nombre.length > 100)
                throw new ReglaError('El nombre debe tener entre 1 y 100 caracteres');
            agregar('nombre', nombre);
        }
        if (b.email !== undefined) {
            const email = texto(b.email).toLowerCase();
            if (!emailValido(email))
                throw new ReglaError('Correo no válido');
            agregar('email', email);
        }
        if (b.rol !== undefined) {
            if (id === req.u.id)
                throw new ReglaError('No puedes cambiar tu propio rol');
            if (b.rol !== 'admin' && b.rol !== 'usuario')
                throw new ReglaError('Rol no válido');
            agregar('rol', b.rol);
        }
        if (b.activo !== undefined) {
            if (typeof b.activo !== 'boolean')
                throw new ReglaError('Estado de usuario no válido');
            if (id === req.u.id && !b.activo)
                throw new ReglaError('No puedes desactivar tu propia cuenta');
            agregar('activo', b.activo);
            if (!b.activo)
                invalidarSesiones = true;
        }
        if (b.password !== undefined) {
            const clave = texto(b.password);
            if (clave.length < 8 || clave.length > 72)
                throw new ReglaError('La contraseña debe tener entre 8 y 72 caracteres');
            agregar('password_hash', await bcrypt.hash(clave, 10));
            invalidarSesiones = true;
        }
        if (invalidarSesiones)
            set.push('version=version+1');
        if (!set.length)
            throw new ReglaError('No se recibieron cambios válidos');
        let u;
        try {
            ({ rows: [u] } = await db.query(`UPDATE usuarios SET ${set.join(',')} WHERE id=$1 RETURNING id,nombre,email,rol,activo`, values));
        }
        catch (e) {
            if (e.code === '23505')
                return void res.status(409).json({ error: 'El correo ya está registrado' });
            throw e;
        }
        if (!u)
            throw new ReglaError('Usuario no encontrado');
        res.json(u);
    });
    app.delete('/api/admin/usuarios/:id', soloAdmin, async (req, res) => {
        const id = idDe(req.params.id);
        if (id === req.u.id)
            throw new ReglaError('No puedes desactivar tu propia cuenta');
        const { rows: [u] } = await db.query('UPDATE usuarios SET activo=FALSE,version=version+1 WHERE id=$1 AND activo=TRUE RETURNING id,nombre,email,rol,activo', [id]);
        if (u)
            return void res.json(u);
        const { rows: [existente] } = await db.query('SELECT id,nombre,email,rol,activo FROM usuarios WHERE id=$1', [id]);
        if (!existente)
            throw new ReglaError('Usuario no encontrado');
        res.json(existente);
    });
    app.get('/api/actividad', async (_req, res) => {
        res.json((await db.query(`SELECT h.id,h.detalle,h.fecha,i.id AS incidencia_id,i.titulo,u.nombre AS usuario
       FROM historial h JOIN incidencias i ON i.id=h.incidencia_id
       JOIN usuarios u ON u.id=h.usuario_id ORDER BY h.fecha DESC,h.id DESC LIMIT 10`)).rows);
    });
    // RF03 a RF10
    app.post('/api/incidencias', async (req, res) => {
        const i = new Incidencia(0, texto(req.body?.titulo), texto(req.body?.prioridad), req.u.id);
        i.descripcion = texto(req.body?.descripcion);
        const id = await repo.crear(i);
        res.status(201).json({ id });
    });
    app.get('/api/incidencias', async (req, res) => {
        const { estado, prioridad, responsableId } = req.query;
        res.json(await gestor.filtrar({ estado, prioridad, responsableId: responsableId ? idDe(responsableId) : undefined }));
    });
    app.get('/api/indicadores', async (_req, res) => { res.json(await gestor.indicadores()); });
    app.get('/api/incidencias/:id', async (req, res) => { res.json(await gestor.obtener(idDe(req.params.id))); });
    app.get('/api/incidencias/:id/historial', async (req, res) => {
        const i = await gestor.obtener(idDe(req.params.id));
        res.json((await db.query('SELECT usuario_id,detalle,fecha FROM historial WHERE incidencia_id=$1 ORDER BY id', [i.id])).rows);
    });
    app.patch('/api/incidencias/:id', async (req, res) => {
        const i = await gestor.obtener(idDe(req.params.id));
        const b = req.body ?? {};
        i.editar(req.u, { titulo: opcional(b.titulo), prioridad: opcional(b.prioridad), descripcion: opcional(b.descripcion) });
        await repo.guardar(i);
        res.json(i);
    });
    app.put('/api/incidencias/:id/estado', async (req, res) => {
        const i = await gestor.obtener(idDe(req.params.id));
        i.cambiarEstado(req.u, req.body?.estado);
        await repo.guardar(i);
        res.json(i);
    });
    app.put('/api/incidencias/:id/responsable', async (req, res) => {
        await gestor.asignar(req.u, idDe(req.params.id), idDe(req.body?.responsableId));
        res.status(204).end();
    });
    app.delete('/api/incidencias/:id', async (req, res) => {
        await gestor.eliminar(req.u, idDe(req.params.id));
        res.status(204).end();
    });
    app.use((e, _req, res, _next) => {
        if (e instanceof ReglaError) {
            const codigo = /no encontrad[oa]/.test(e.message) ? 404 : /autorización|administrador/.test(e.message) ? 403 : 400;
            return void res.status(codigo).json({ error: e.message });
        }
        console.error(e);
        res.status(e.status ?? 500).json({ error: e.status ? 'Solicitud no válida' : 'Error interno' });
    });
    return app;
}
