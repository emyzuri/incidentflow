import { Incidencia, ReglaError, Usuario, validarEstado, validarPrioridad } from './incidencia.js';

export interface Repositorio {
  buscar(id: number): Promise<Incidencia | undefined>;
  listar(): Promise<Incidencia[]>;
  guardar(i: Incidencia): Promise<void>;
  eliminar(id: number): Promise<void>;
  usuarioActivo(id: number): Promise<boolean>;
}
export interface Filtro { estado?: string; prioridad?: string; responsableId?: number }

export class GestorIncidencias {
  constructor(private repo: Repositorio) {}

  async obtener(id: number) {
    const i = await this.repo.buscar(id);
    if (!i) throw new ReglaError('Incidencia no encontrada');
    return i;
  }
  async asignar(admin: Usuario, id: number, responsableId: number) {
    const i = await this.obtener(id);
    if (!(await this.repo.usuarioActivo(responsableId)))
      throw new ReglaError('El responsable no está registrado o está desactivado');
    i.asignar(admin, responsableId);
    await this.repo.guardar(i);
  }
  async eliminar(u: Usuario, id: number) {
    if (u.rol !== 'admin') throw new ReglaError('Solo un administrador puede eliminar');
    await this.obtener(id);
    await this.repo.eliminar(id);
  }
  async filtrar(f: Filtro) {
    // Un filtro vacío equivale a no filtrar; uno desconocido es un error del cliente
    if (f.estado) validarEstado(f.estado);
    if (f.prioridad) validarPrioridad(f.prioridad);
    return (await this.repo.listar()).filter(i =>
      (!f.estado || i.estado === f.estado) &&
      (!f.prioridad || i.prioridad === f.prioridad) &&
      (f.responsableId === undefined || i.responsableId === f.responsableId));
  }
  async indicadores() {
    const porEstado = { pendiente: 0, en_proceso: 0, resuelta: 0, cerrada: 0 };
    const porPrioridad = { baja: 0, media: 0, alta: 0, critica: 0 };
    const todas = await this.repo.listar();
    for (const i of todas) { porEstado[i.estado]++; porPrioridad[i.prioridad]++; }
    return { total: todas.length, porEstado, porPrioridad };
  }
}
