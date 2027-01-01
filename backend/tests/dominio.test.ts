import { describe, it, expect, vi } from 'vitest';
import { Incidencia, Usuario } from '../src/incidencia';
import { GestorIncidencias, Repositorio } from '../src/gestor';

const admin: Usuario = { id: 1, rol: 'admin' };
const autor: Usuario = { id: 2, rol: 'usuario' };
const ajeno: Usuario = { id: 3, rol: 'usuario' };
const inicio = new Date('2026-01-10T10:00:00Z');
const nueva = () => new Incidencia(1, 'Fallo de red', 'alta', autor.id, inicio);
const cerrada = () => {
  const i = nueva();
  for (const e of ['en_proceso', 'resuelta', 'cerrada'] as const) i.cambiarEstado(admin, e);
  return i;
};
const repo = (i?: Incidencia, existe = true): Repositorio => ({
  buscar: vi.fn(async () => i), listar: vi.fn(async () => (i ? [i] : [])),
  guardar: vi.fn(), eliminar: vi.fn(), usuarioActivo: vi.fn(async () => existe),
});

describe('Incidencia', () => {
  it('CP-U01 registra en estado pendiente', () => expect(nueva().estado).toBe('pendiente'));
  it('CP-U02 rechaza título vacío', () => expect(() => new Incidencia(1, '   ', 'alta', 2)).toThrow('título'));
  it('CP-L01 límite de título: 150 sí, 151 no', () => {
    expect(() => new Incidencia(1, 'a'.repeat(150), 'baja', 2)).not.toThrow();
    expect(() => new Incidencia(1, 'a'.repeat(151), 'baja', 2)).toThrow();
  });
  it('CP-U03 rechaza prioridad inválida', () => expect(() => new Incidencia(1, 'x', 'urgente', 2)).toThrow('Prioridad'));
  it('CP-U04 actualiza estado y registra historial', () => {
    const i = nueva(); i.cambiarEstado(autor, 'en_proceso');
    expect(i.estado).toBe('en_proceso');
    expect(i.historial).toHaveLength(1);
  });
  it('CP-U09 la edición registra en el historial solo lo que cambió', () => {
    const i = nueva();
    i.editar(autor, { titulo: i.titulo, prioridad: i.prioridad, descripcion: 'Sin conexión en el piso 2' });
    expect(i.historial.map(c => c.detalle)).toEqual(['Edición: descripción "" → "Sin conexión en el piso 2"']);
    i.editar(autor, { titulo: 'Sin red', prioridad: 'critica', descripcion: 'x'.repeat(100) });
    expect(i.historial[1].detalle).toBe(
      `Edición: título "Fallo de red" → "Sin red"; prioridad alta → critica; descripción "Sin conexión en el piso 2" → "${'x'.repeat(80)}…"`);
  });
  it('CP-U10 guardar sin cambios no ensucia el historial', () => {
    const i = nueva(); i.editar(autor, { titulo: ' Fallo de red ', prioridad: 'alta' }); i.editar(autor, {});
    expect(i.historial).toHaveLength(0);
  });
  it('CP-U11 el responsable asignado puede atender la incidencia', () => {
    const i = nueva(); i.asignar(admin, ajeno.id); i.cambiarEstado(ajeno, 'en_proceso');
    expect([i.estado, i.responsableId]).toEqual(['en_proceso', ajeno.id]);
    expect(() => i.asignar(autor, autor.id)).toThrow('administrador');
  });
  it('CP-N01 cerrada no se edita ni asigna', () => {
    expect(() => cerrada().editar(admin, { titulo: 'x' })).toThrow('reabrirse');
    expect(() => cerrada().asignar(admin, 2)).toThrow('reabrirse');
  });
  it('CP-O01 reabrir permite editar y borra la resolución', () => {
    const i = cerrada(); i.cambiarEstado(admin, 'en_proceso'); i.editar(admin, { prioridad: 'baja' });
    expect([i.prioridad, i.fechaResolucion]).toEqual(['baja', undefined]);
  });
  it('CP-L02 resolución: igual al registro sí, 1 ms antes no', () => {
    const i = nueva(); i.cambiarEstado(admin, 'en_proceso');
    expect(() => i.cambiarEstado(admin, 'resuelta', new Date(inicio.getTime() - 1))).toThrow('anterior');
    i.cambiarEstado(admin, 'resuelta', inicio);
    expect(i.estado).toBe('resuelta');
  });
  it('CP-N02 usuario ajeno no modifica', () => expect(() => nueva().editar(ajeno, { titulo: 'x' })).toThrow('autorización'));
  it('CP-N03 transición inválida', () => expect(() => nueva().cambiarEstado(admin, 'cerrada')).toThrow('Transición'));
  it('CP-O02 edición fallida no deja cambios parciales', () => {
    const i = nueva();
    expect(() => i.editar(autor, { titulo: 'Otro', prioridad: 'x' })).toThrow();
    expect(i.titulo).toBe('Fallo de red');
  });
});

describe('GestorIncidencias (repositorio simulado)', () => {
  it('CP-O03 asigna y guarda', async () => {
    const i = nueva(), r = repo(i); await new GestorIncidencias(r).asignar(admin, 1, 3);
    expect(i.responsableId).toBe(3);
    expect(r.guardar).toHaveBeenCalledOnce();
  });
  it('CP-U05 rechaza responsable no registrado', async () => {
    const r = repo(nueva(), false);
    await expect(new GestorIncidencias(r).asignar(admin, 1, 99)).rejects.toThrow('registrado');
    expect(r.guardar).not.toHaveBeenCalled();
  });
  it('CP-U06 solo admin elimina', async () => {
    const r = repo(nueva()); const g = new GestorIncidencias(r);
    await expect(g.eliminar(autor, 1)).rejects.toThrow('administrador');
    await g.eliminar(admin, 1);
    expect(r.eliminar).toHaveBeenCalledOnce();
  });
  it('CP-N04 incidencia inexistente', async () =>
    await expect(new GestorIncidencias(repo()).obtener(9)).rejects.toThrow('no encontrada'));
  it('CP-U07 filtra por estado y prioridad', async () => {
    const g = new GestorIncidencias(repo(nueva()));
    expect(await g.filtrar({ estado: 'pendiente', prioridad: 'alta' })).toHaveLength(1);
    expect(await g.filtrar({ responsableId: 3 })).toHaveLength(0);
  });
  it('CP-N07 rechaza filtros con estado o prioridad inexistentes', async () => {
    const g = new GestorIncidencias(repo(nueva()));
    await expect(g.filtrar({ estado: 'foo' })).rejects.toThrow('Estado no válido');
    await expect(g.filtrar({ prioridad: 'urgente' })).rejects.toThrow('Prioridad no válida');
  });
  it('CP-U08 calcula indicadores', async () => {
    const r = await new GestorIncidencias(repo(nueva())).indicadores();
    expect([r.total, r.porEstado.pendiente, r.porPrioridad.alta]).toEqual([1, 1, 1]);
  });
});
