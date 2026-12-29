import { ReglaError } from './incidencia.js';
export class GestorIncidencias {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async obtener(id) {
        const i = await this.repo.buscar(id);
        if (!i)
            throw new ReglaError('Incidencia no encontrada');
        return i;
    }
    async asignar(admin, id, responsableId) {
        const i = await this.obtener(id);
        if (!(await this.repo.usuarioExiste(responsableId)))
            throw new ReglaError('El responsable no está registrado');
        i.asignar(admin, responsableId);
        await this.repo.guardar(i);
    }
    async eliminar(u, id) {
        if (u.rol !== 'admin')
            throw new ReglaError('Solo un administrador puede eliminar');
        await this.obtener(id);
        await this.repo.eliminar(id);
    }
    async filtrar(f) {
        return (await this.repo.listar()).filter(i => (!f.estado || i.estado === f.estado) &&
            (!f.prioridad || i.prioridad === f.prioridad) &&
            (f.responsableId === undefined || i.responsableId === f.responsableId));
    }
    async indicadores() {
        const porEstado = { pendiente: 0, en_proceso: 0, resuelta: 0, cerrada: 0 };
        const porPrioridad = { baja: 0, media: 0, alta: 0, critica: 0 };
        const todas = await this.repo.listar();
        for (const i of todas) {
            porEstado[i.estado]++;
            porPrioridad[i.prioridad]++;
        }
        return { total: todas.length, porEstado, porPrioridad };
    }
}
