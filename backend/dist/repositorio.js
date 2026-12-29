import { Incidencia } from './incidencia.js';
const mapear = (f) => Object.assign(new Incidencia(f.id, f.titulo, f.prioridad, f.creador_id, f.fecha_registro), { descripcion: f.descripcion, estado: f.estado, responsableId: f.responsable_id ?? undefined, fechaResolucion: f.fecha_resolucion ?? undefined });
export class RepositorioPg {
    db;
    constructor(db) {
        this.db = db;
    }
    async buscar(id) {
        const { rows: [f] } = await this.db.query('SELECT * FROM incidencias WHERE id=$1', [id]);
        return f && mapear(f);
    }
    async listar() {
        return (await this.db.query('SELECT * FROM incidencias ORDER BY id DESC')).rows.map(mapear);
    }
    async crear(i) {
        const c = await this.db.connect();
        try {
            await c.query('BEGIN');
            const { rows: [r] } = await c.query('INSERT INTO incidencias(titulo,descripcion,prioridad,creador_id,fecha_registro) VALUES($1,$2,$3,$4,$5) RETURNING id', [i.titulo, i.descripcion, i.prioridad, i.creadorId, i.fechaRegistro]);
            await c.query('INSERT INTO historial(incidencia_id,usuario_id,detalle) VALUES($1,$2,$3)', [r.id, i.creadorId, 'Incidencia creada']);
            await c.query('COMMIT');
            return r.id;
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
    }
    async guardar(i) {
        const c = await this.db.connect();
        try {
            await c.query('BEGIN');
            await c.query('UPDATE incidencias SET titulo=$2,descripcion=$3,prioridad=$4,estado=$5,responsable_id=$6,fecha_resolucion=$7 WHERE id=$1', [i.id, i.titulo, i.descripcion, i.prioridad, i.estado, i.responsableId ?? null, i.fechaResolucion ?? null]);
            for (const h of i.historial)
                await c.query('INSERT INTO historial(incidencia_id,usuario_id,detalle,fecha) VALUES($1,$2,$3,$4)', [i.id, h.usuarioId, h.detalle, h.fecha]);
            await c.query('COMMIT');
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
    }
    async eliminar(id) { await this.db.query('DELETE FROM incidencias WHERE id=$1', [id]); }
    async usuarioExiste(id) {
        return !!(await this.db.query('SELECT 1 FROM usuarios WHERE id=$1', [id])).rowCount;
    }
}
