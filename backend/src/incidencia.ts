export const PRIORIDADES = ['baja', 'media', 'alta', 'critica'] as const;
export type Prioridad = (typeof PRIORIDADES)[number];
export const ESTADOS = ['pendiente', 'en_proceso', 'resuelta', 'cerrada'] as const;
export type Estado = (typeof ESTADOS)[number];
export interface Usuario { id: number; rol: 'admin' | 'usuario' }
export interface Cambio { usuarioId: number; detalle: string; fecha: Date }
export class ReglaError extends Error {}

const TRANSICIONES: Record<Estado, Estado[]> = {
  pendiente: ['en_proceso'],
  en_proceso: ['pendiente', 'resuelta'],
  resuelta: ['en_proceso', 'cerrada'],
  cerrada: ['en_proceso'], // reapertura
};

function validarTitulo(t: string): string {
  const limpio = t.trim();
  if (!limpio || limpio.length > 150) throw new ReglaError('El título debe tener entre 1 y 150 caracteres');
  return limpio;
}
export function validarPrioridad(p: string): Prioridad {
  if (!PRIORIDADES.includes(p as Prioridad)) throw new ReglaError('Prioridad no válida');
  return p as Prioridad;
}
export function validarEstado(e: string): Estado {
  if (!ESTADOS.includes(e as Estado)) throw new ReglaError('Estado no válido');
  return e as Estado;
}
const recortar = (t: string) => (t.length > 80 ? t.slice(0, 80) + '…' : t);

export class Incidencia {
  titulo: string;
  descripcion = '';
  prioridad: Prioridad;
  estado: Estado = 'pendiente';
  responsableId?: number;
  fechaResolucion?: Date;
  readonly historial: Cambio[] = [];

  constructor(readonly id: number, titulo: string, prioridad: string,
    readonly creadorId: number, readonly fechaRegistro = new Date()) {
    this.titulo = validarTitulo(titulo);
    this.prioridad = validarPrioridad(prioridad);
  }

  private autorizar(u: Usuario) {
    if (u.rol !== 'admin' && u.id !== this.creadorId && u.id !== this.responsableId)
      throw new ReglaError('Sin autorización para modificar');
  }
  private exigirAbierta() {
    if (this.estado === 'cerrada') throw new ReglaError('Incidencia cerrada: debe reabrirse');
  }
  private registrar(u: Usuario, detalle: string) {
    this.historial.push({ usuarioId: u.id, detalle, fecha: new Date() });
  }

  editar(u: Usuario, datos: { titulo?: string; prioridad?: string; descripcion?: string }) {
    this.autorizar(u);
    this.exigirAbierta();
    // Validar todo antes de modificar, para no dejar cambios a medias
    const titulo = datos.titulo === undefined ? this.titulo : validarTitulo(datos.titulo);
    const prioridad = datos.prioridad === undefined ? this.prioridad : validarPrioridad(datos.prioridad);
    const descripcion = datos.descripcion ?? this.descripcion;
    const cambios: string[] = [];
    if (titulo !== this.titulo) cambios.push(`título "${this.titulo}" → "${titulo}"`);
    if (prioridad !== this.prioridad) cambios.push(`prioridad ${this.prioridad} → ${prioridad}`);
    if (descripcion !== this.descripcion)
      cambios.push(`descripción "${recortar(this.descripcion)}" → "${recortar(descripcion)}"`);
    if (!cambios.length) return;
    this.registrar(u, `Edición: ${cambios.join('; ')}`);
    Object.assign(this, { titulo, prioridad, descripcion });
  }

  cambiarEstado(u: Usuario, nuevo: Estado, fecha = new Date()) {
    this.autorizar(u);
    if (!TRANSICIONES[this.estado].includes(nuevo))
      throw new ReglaError(`Transición no permitida: ${this.estado} → ${nuevo}`);
    if (nuevo === 'resuelta') {
      if (fecha < this.fechaRegistro) throw new ReglaError('La resolución no puede ser anterior al registro');
      this.fechaResolucion = fecha;
    } else if (nuevo !== 'cerrada') this.fechaResolucion = undefined;
    this.registrar(u, `Estado: ${this.estado} → ${nuevo}`);
    this.estado = nuevo;
  }

  asignar(u: Usuario, responsableId: number) {
    if (u.rol !== 'admin') throw new ReglaError('Solo un administrador puede asignar');
    this.exigirAbierta();
    this.responsableId = responsableId;
    this.registrar(u, `Responsable: ${responsableId}`);
  }
}
