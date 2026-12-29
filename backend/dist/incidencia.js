export const PRIORIDADES = ['baja', 'media', 'alta', 'critica'];
export class ReglaError extends Error {
}
const TRANSICIONES = {
    pendiente: ['en_proceso'],
    en_proceso: ['pendiente', 'resuelta'],
    resuelta: ['en_proceso', 'cerrada'],
    cerrada: ['en_proceso'], // reapertura
};
function validarTitulo(t) {
    const limpio = t.trim();
    if (!limpio || limpio.length > 150)
        throw new ReglaError('El título debe tener entre 1 y 150 caracteres');
    return limpio;
}
function validarPrioridad(p) {
    if (!PRIORIDADES.includes(p))
        throw new ReglaError('Prioridad no válida');
    return p;
}
export class Incidencia {
    id;
    creadorId;
    fechaRegistro;
    titulo;
    descripcion = '';
    prioridad;
    estado = 'pendiente';
    responsableId;
    fechaResolucion;
    historial = [];
    constructor(id, titulo, prioridad, creadorId, fechaRegistro = new Date()) {
        this.id = id;
        this.creadorId = creadorId;
        this.fechaRegistro = fechaRegistro;
        this.titulo = validarTitulo(titulo);
        this.prioridad = validarPrioridad(prioridad);
    }
    autorizar(u) {
        if (u.rol !== 'admin' && u.id !== this.creadorId && u.id !== this.responsableId)
            throw new ReglaError('Sin autorización para modificar');
    }
    exigirAbierta() {
        if (this.estado === 'cerrada')
            throw new ReglaError('Incidencia cerrada: debe reabrirse');
    }
    registrar(u, detalle) {
        this.historial.push({ usuarioId: u.id, detalle, fecha: new Date() });
    }
    editar(u, datos) {
        this.autorizar(u);
        this.exigirAbierta();
        // Validar todo antes de modificar, para no dejar cambios a medias
        const titulo = datos.titulo === undefined ? this.titulo : validarTitulo(datos.titulo);
        const prioridad = datos.prioridad === undefined ? this.prioridad : validarPrioridad(datos.prioridad);
        this.registrar(u, `Edición: "${this.titulo}" (${this.prioridad}) → "${titulo}" (${prioridad})`);
        Object.assign(this, { titulo, prioridad, descripcion: datos.descripcion ?? this.descripcion });
    }
    cambiarEstado(u, nuevo, fecha = new Date()) {
        this.autorizar(u);
        if (!TRANSICIONES[this.estado].includes(nuevo))
            throw new ReglaError(`Transición no permitida: ${this.estado} → ${nuevo}`);
        if (nuevo === 'resuelta') {
            if (fecha < this.fechaRegistro)
                throw new ReglaError('La resolución no puede ser anterior al registro');
            this.fechaResolucion = fecha;
        }
        else if (nuevo !== 'cerrada')
            this.fechaResolucion = undefined;
        this.registrar(u, `Estado: ${this.estado} → ${nuevo}`);
        this.estado = nuevo;
    }
    asignar(u, responsableId) {
        if (u.rol !== 'admin')
            throw new ReglaError('Solo un administrador puede asignar');
        this.exigirAbierta();
        this.responsableId = responsableId;
        this.registrar(u, `Responsable: ${responsableId}`);
    }
}
