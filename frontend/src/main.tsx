import { useEffect, useState, FormEvent, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, ListChecks, LogOut, Plus, UserRound, Users, X } from 'lucide-react';
import './styles.css';

const ESTADOS: Record<string, string> = { pendiente: 'Pendiente', en_proceso: 'En proceso', resuelta: 'Resuelta', cerrada: 'Cerrada' };
const PRIOS: Record<string, string> = { baja: 'Baja', media: 'Media', alta: 'Alta', critica: 'Crítica' };
const SIGUIENTE: Record<string, [string, string][]> = {
  pendiente: [['en_proceso', 'Iniciar atención']],
  en_proceso: [['resuelta', 'Marcar resuelta'], ['pendiente', 'Devolver a pendiente']],
  resuelta: [['cerrada', 'Cerrar'], ['en_proceso', 'Retomar']],
  cerrada: [['en_proceso', 'Reabrir']],
};
const sesion = () => JSON.parse(sessionStorage.getItem('s') ?? 'null');

async function api(ruta: string, metodo = 'GET', cuerpo?: unknown) {
  const r = await fetch('/api' + ruta, { method: metodo, body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (sesion()?.token ?? '') } });
  const d = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.status === 401 && ruta !== '/login') { sessionStorage.clear(); location.reload(); }
  if (!r.ok) throw new Error(d?.error ?? 'No se pudo conectar con el servidor');
  return d;
}

const Opciones = ({ de }: { de: Record<string, string> }) => <>{Object.entries(de).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</>;
const Marca = ({ tipo, v }: { tipo: 'estado' | 'prio'; v: string }) => <span className={`marca ${tipo}-${v}`}>{(tipo === 'estado' ? ESTADOS : PRIOS)[v]}</span>;
const Modal = ({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) => (
  <div className="velo"><div className="modal" role="dialog" aria-label={titulo}>
    <header><h2>{titulo}</h2><button className="icono" onClick={cerrar} aria-label="Cerrar ventana"><X size={18} /></button></header>{children}
  </div></div>);

function Acceso({ entrar }: { entrar: () => void }) {
  const [alta, setAlta] = useState(false), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setOcupado(true);
    const d = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (alta) { await api('/registro', 'POST', d); setAlta(false); setMsg('Cuenta creada. Ya puedes iniciar sesión.'); }
      else { sessionStorage.setItem('s', JSON.stringify(await api('/login', 'POST', d))); entrar(); }
    } catch (x) { setMsg((x as Error).message); }
    setOcupado(false);
  }
  return <main className="acceso"><form onSubmit={enviar}>
    <b className="logo">IncidentFlow</b><h1>{alta ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
    {alta && <label>Nombre<input name="nombre" required maxLength={100} /></label>}
    <label>Correo<input name="email" type="email" required /></label>
    <label>Contraseña<input name="password" type="password" required minLength={8} maxLength={72} /></label>
    {msg && <p role="status" className="aviso">{msg}</p>}
    <button className="principal" disabled={ocupado}>{alta ? 'Crear cuenta' : 'Iniciar sesión'}</button>
    <button type="button" className="enlace" onClick={() => { setAlta(!alta); setMsg(''); }}>{alta ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button>
  </form></main>;
}

function Panel({ salir }: { salir: () => void }) {
  const s = sesion();
  const [vista, setVista] = useState<'inicio' | 'lista' | 'usuarios'>('inicio');
  const [lista, setLista] = useState<any[]>(), [ind, setInd] = useState<any>(), [usuarios, setUsuarios] = useState<any[]>([]);
  const [actividad, setActividad] = useState<any[]>([]), [perfil, setPerfil] = useState<any>(), [editarPerfil, setEditarPerfil] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<any>(false), [confirmarDesactivar, setConfirmarDesactivar] = useState<number>();
  const [f, setF] = useState({ estado: '', prioridad: '', responsableId: '' }), [q, setQ] = useState(''), [pag, setPag] = useState(0);
  const [sel, setSel] = useState<any>(), [hist, setHist] = useState<any[]>([]), [nueva, setNueva] = useState(false), [borrar, setBorrar] = useState(false), [msg, setMsg] = useState('');
  const nombre = (id?: number) => usuarios.find(u => u.id === id)?.nombre ?? 'Sin asignar';

  async function cargar() {
    const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    const [l, i, u, a, me] = await Promise.all([
      api('/incidencias?' + (vista === 'lista' ? p : '')), api('/indicadores'),
      api(s.rol === 'admin' ? '/admin/usuarios' : '/usuarios'),
      api('/actividad'), api('/perfil'),
    ]);
    setLista(l); setInd(i); setUsuarios(u); setActividad(a); setPerfil(me);
  }
  useEffect(() => { cargar().catch(e => setMsg(e.message)); }, [f, vista]);

  async function abrir(id: number) {
    try { const [i, h] = await Promise.all([api('/incidencias/' + id), api(`/incidencias/${id}/historial`)]); setSel(i); setHist(h); }
    catch (e) { setMsg((e as Error).message); }
  }
  async function hacer(ruta: string, metodo: string, cuerpo: unknown, ok: string) {
    try { await api(ruta, metodo, cuerpo); setMsg(ok); await cargar(); return true; }
    catch (e) { setMsg((e as Error).message); return false; }
  }
  const actualizar = async (sub: string, metodo: string, cuerpo: unknown, ok: string) => {
    if (await hacer(`/incidencias/${sel.id}${sub}`, metodo, cuerpo, ok)) await abrir(sel.id);
  };
  const datos = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
  const campos = (i?: any) => <>
    <label>Título<input name="titulo" required maxLength={150} defaultValue={i?.titulo} /></label>
    <label>Descripción<textarea name="descripcion" rows={4} defaultValue={i?.descripcion} /></label>
    <label>Prioridad<select name="prioridad" defaultValue={i?.prioridad ?? 'media'}><Opciones de={PRIOS} /></select></label></>;

  const filtradas = (lista ?? []).filter(i => i.titulo.toLowerCase().includes(q.toLowerCase()));
  const paginas = Math.max(1, Math.ceil(filtradas.length / 8)), actual = Math.min(pag, paginas - 1);
  const filas = vista === 'inicio' ? filtradas.slice(0, 5) : filtradas.slice(actual * 8, actual * 8 + 8);
  const filtro = (k: keyof typeof f, t: string, hijos: ReactNode) =>
    <select aria-label={t} value={f[k]} onChange={e => { setF({ ...f, [k]: e.target.value }); setPag(0); }}><option value="">{t}</option>{hijos}</select>;

  return <div className="app">
    <nav><b className="logo">IncidentFlow</b>
      <button className={vista === 'inicio' ? 'activo' : ''} onClick={() => { setVista('inicio'); setQ(''); }}><LayoutDashboard size={17} />Resumen</button>
      <button className={vista === 'lista' ? 'activo' : ''} onClick={() => setVista('lista')}><ListChecks size={17} />Incidencias</button>
      {s.rol === 'admin' && <button className={vista === 'usuarios' ? 'activo' : ''} onClick={() => setVista('usuarios')}><Users size={17} />Usuarios</button>}
    </nav>
    <div className="cuerpo">
      <div className="barra"><button className="enlace" onClick={() => setEditarPerfil(true)}><UserRound size={16} />{perfil?.nombre ?? s.nombre} ({s.rol === 'admin' ? 'administrador' : 'usuario'})</button>
        <button className="enlace" onClick={async () => { await api('/logout', 'POST').catch(() => {}); salir(); }}><LogOut size={16} />Cerrar sesión</button></div>
      <main>
        <div className="titulo"><h1>{vista === 'inicio' ? 'Resumen de la operación' : vista === 'lista' ? 'Incidencias' : 'Administración de usuarios'}</h1>
          {vista === 'usuarios' && s.rol === 'admin'
            ? <button className="principal" onClick={() => setUsuarioEditando(null)}><Plus size={16} />Nuevo usuario</button>
            : <button className="principal" onClick={() => setNueva(true)}><Plus size={16} />Nueva incidencia</button>}</div>
        {msg && <p className="aviso" role="status">{msg}<button className="icono" aria-label="Descartar" onClick={() => setMsg('')}><X size={14} /></button></p>}
        {vista === 'inicio' && ind && <>
          <ol className="flujo">{Object.entries(ESTADOS).map(([k, t]) => <li key={k} className={`estado-${k}`}><strong>{ind.porEstado[k]}</strong>{t}</li>)}</ol>
          <section className="bloque"><h2>Por prioridad ({ind.total} en total)</h2>
            {Object.entries(PRIOS).map(([k, t]) => <div className="medida" key={k}><span>{t}</span><i><b className={`prio-${k}`} style={{ width: `${(ind.porPrioridad[k] / (ind.total || 1)) * 100}%` }} /></i>{ind.porPrioridad[k]}</div>)}</section>
          <section className="bloque"><h2>Actividad reciente</h2>
            {actividad.length ? <ul>{actividad.map(a => <li key={a.id}>{a.detalle.replace(/^Responsable: (\d+)$/, (_: string, id: string) => 'Responsable: ' + nombre(Number(id)))}: <strong>{a.titulo}</strong><small>{a.usuario}, {new Date(a.fecha).toLocaleString('es')}</small></li>)}</ul> : <p>Sin actividad reciente.</p>}
          </section>
          <h2>Incidencias recientes</h2></>}
        {vista === 'usuarios' && s.rol === 'admin' && <table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
          {usuarios.map(u => <tr key={u.id}><td>{u.nombre}</td><td>{u.email}</td><td>
            <select aria-label={`Rol de ${u.nombre}`} value={u.rol} disabled={u.id === perfil?.id}
              onChange={async e => {
                try { await api(`/admin/usuarios/${u.id}`, 'PATCH', { rol: e.target.value }); setMsg('Rol actualizado'); await cargar(); }
                catch (x) { setMsg((x as Error).message); }
              }}><option value="usuario">Usuario</option><option value="admin">Administrador</option></select>
          </td><td>{u.activo ? 'Activo' : 'Desactivado'}</td><td><div className="acciones-usuario">
            <button onClick={() => setUsuarioEditando(u)}>Editar</button>
            {u.activo
              ? <button className="peligro" disabled={u.id === perfil?.id} onClick={async () => {
                if (confirmarDesactivar !== u.id) { setConfirmarDesactivar(u.id); return; }
                if (await hacer(`/admin/usuarios/${u.id}`, 'DELETE', undefined, 'Usuario desactivado')) setConfirmarDesactivar(undefined);
              }}>{confirmarDesactivar === u.id ? 'Confirmar' : 'Desactivar'}</button>
              : <button onClick={() => hacer(`/admin/usuarios/${u.id}`, 'PATCH', { activo: true }, 'Usuario reactivado')}>Reactivar</button>}
          </div></td></tr>)}
        </tbody></table>}
        {vista === 'lista' && <div className="filtros">
          <input aria-label="Buscar por título" placeholder="Buscar por título" value={q} onChange={e => { setQ(e.target.value); setPag(0); }} />
          {filtro('estado', 'Todos los estados', <Opciones de={ESTADOS} />)}
          {filtro('prioridad', 'Todas las prioridades', <Opciones de={PRIOS} />)}
          {filtro('responsableId', 'Todos los responsables', usuarios.filter(u => u.activo).map(u => <option key={u.id} value={u.id}>{u.nombre}</option>))}
        </div>}
        {vista !== 'usuarios' && (!lista ? <p className="vacio">Cargando incidencias…</p> : !filas.length ? <p className="vacio">No hay incidencias que mostrar. Crea una o cambia los filtros.</p> :
          <table><thead><tr><th>Incidencia</th><th>Estado</th><th>Prioridad</th><th>Responsable</th><th>Registro</th></tr></thead><tbody>
            {filas.map(i => <tr key={i.id}><td><button className="enlace" onClick={() => abrir(i.id)}>{i.titulo}</button></td><td><Marca tipo="estado" v={i.estado} /></td><td><Marca tipo="prio" v={i.prioridad} /></td><td>{nombre(i.responsableId)}</td><td>{new Date(i.fechaRegistro).toLocaleDateString('es')}</td></tr>)}
          </tbody></table>)}
        {vista === 'lista' && <div className="paginas"><button disabled={!actual} onClick={() => setPag(actual - 1)}>Anterior</button>Página {actual + 1} de {paginas}<button disabled={actual >= paginas - 1} onClick={() => setPag(actual + 1)}>Siguiente</button></div>}
      </main>
    </div>
    {nueva && <Modal titulo="Nueva incidencia" cerrar={() => setNueva(false)}>
      <form onSubmit={async e => { if (await hacer('/incidencias', 'POST', datos(e), 'Incidencia registrada')) setNueva(false); }}>{campos()}<button className="principal">Registrar incidencia</button></form></Modal>}
    {usuarioEditando !== false && <Modal titulo={usuarioEditando ? 'Editar usuario' : 'Nuevo usuario'} cerrar={() => setUsuarioEditando(false)}>
      <form onSubmit={async e => {
        const d = datos(e);
        const esEdicion = Boolean(usuarioEditando);
        if (esEdicion && !d.password) delete d.password;
        const ok = await hacer(esEdicion ? `/admin/usuarios/${usuarioEditando.id}` : '/admin/usuarios',
          esEdicion ? 'PATCH' : 'POST', d, esEdicion ? 'Usuario actualizado' : 'Usuario creado');
        if (ok) setUsuarioEditando(false);
      }}>
        <label>Nombre<input name="nombre" required maxLength={100} defaultValue={usuarioEditando?.nombre} /></label>
        <label>Correo<input name="email" type="email" required maxLength={150} defaultValue={usuarioEditando?.email} /></label>
        <label>Contraseña<input name="password" type="password" minLength={8} maxLength={72} required={!usuarioEditando}
          disabled={usuarioEditando?.id === perfil?.id}
          placeholder={usuarioEditando ? 'Vacío para conservar la actual' : 'Mínimo 8 caracteres'} /></label>
        <label>Rol<select name="rol" defaultValue={usuarioEditando?.rol ?? 'usuario'} disabled={usuarioEditando?.id === perfil?.id}>
          <option value="usuario">Usuario</option><option value="admin">Administrador</option></select></label>
        <button className="principal">{usuarioEditando ? 'Guardar cambios' : 'Crear usuario'}</button>
      </form>
    </Modal>}
    {editarPerfil && <Modal titulo="Mi perfil" cerrar={() => setEditarPerfil(false)}>
      <form onSubmit={async e => {
        const d = datos(e);
        if (await hacer('/perfil', 'PATCH', d, 'Perfil actualizado')) { setPerfil({ ...perfil, ...d }); setEditarPerfil(false); }
      }}>
        <label>Nombre<input name="nombre" required maxLength={100} defaultValue={perfil?.nombre ?? s.nombre} /></label>
        <label>Correo<input value={perfil?.email ?? ''} readOnly /></label>
        <button className="principal">Guardar perfil</button>
      </form>
    </Modal>}
    {sel && <Modal titulo={`Incidencia ${sel.id}`} cerrar={() => { setSel(undefined); setBorrar(false); }}>
      {msg && <p className="aviso" role="status">{msg}</p>}
      <p><Marca tipo="estado" v={sel.estado} /> <Marca tipo="prio" v={sel.prioridad} /></p>
      <div className="acciones">{SIGUIENTE[sel.estado].map(([e, t]) => <button key={e} onClick={() => actualizar('/estado', 'PUT', { estado: e }, 'Estado actualizado')}>{t}</button>)}</div>
      <form key={sel.id} onSubmit={e => actualizar('', 'PATCH', datos(e), 'Cambios guardados')}><fieldset disabled={sel.estado === 'cerrada'}>{campos(sel)}<button className="principal">Guardar cambios</button></fieldset></form>
      {s.rol === 'admin' && <label>Responsable<select disabled={sel.estado === 'cerrada'} value={sel.responsableId ?? ''} onChange={e => actualizar('/responsable', 'PUT', { responsableId: e.target.value }, 'Responsable asignado')}>
        <option value="" disabled>Sin asignar</option>{usuarios.filter(u => u.activo || u.id === sel.responsableId).map(u =>
          <option key={u.id} value={u.id} disabled={!u.activo}>{u.nombre}{u.activo ? '' : ' (desactivado)'}</option>)}</select></label>}
      <h3>Historial</h3>{hist.length ? <ul>{hist.map((h, n) => <li key={n}>{h.detalle.replace(/^Responsable: (\d+)$/, (_: string, id: string) => 'Responsable: ' + nombre(Number(id)))}<small>{nombre(h.usuario_id)}, {new Date(h.fecha).toLocaleString('es')}</small></li>)}</ul> : <p>Sin cambios registrados.</p>}
      {s.rol === 'admin' && <button className="peligro" onClick={async () => { if (!borrar) return setBorrar(true); if (await hacer('/incidencias/' + sel.id, 'DELETE', undefined, 'Incidencia eliminada')) { setSel(undefined); setBorrar(false); } }}>{borrar ? 'Confirmar eliminación' : 'Eliminar incidencia'}</button>}
    </Modal>}
  </div>;
}
function App() {
  const [dentro, setDentro] = useState(!!sesion());
  return dentro ? <Panel salir={() => { sessionStorage.clear(); setDentro(false); }} /> : <Acceso entrar={() => setDentro(true)} />;
}
createRoot(document.getElementById('root')!).render(<App />);
