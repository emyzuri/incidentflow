#!/usr/bin/env python3
"""Validación con escenarios de usuario por rol desde la interfaz web (CP-S10 a CP-S12).

Uso (con el ambiente TEST levantado: bash run.sh test):
    pip install playwright && playwright install chromium
    python3 scripts/prueba_escenarios.py [chromium|firefox|webkit]

Recorre una incidencia de principio a fin con tres personas: quien la reporta (usuario),
quien la atiende (responsable) y quien coordina (administrador).
Al terminar elimina la incidencia y desactiva las dos cuentas creadas.
Sale con código 1 si algún paso falla.
"""
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
env = dict(l.split("=", 1) for l in (RAIZ / "envs/test.env").read_text().splitlines() if "=" in l)
URL = f"http://localhost:{env['WEB_PORT']}"
MARCA = str(int(time.time()))
CLAVE = f"Clave-{MARCA}"
TITULO = f"Escenario {MARCA}"
REPORTA = (f"Reporta {MARCA}", f"reporta-{MARCA}@incidentflow.test")
ATIENDE = (f"Atiende {MARCA}", f"atiende-{MARCA}@incidentflow.test")


class Persona:
    """Una sesión de navegador independiente."""

    def __init__(self, nav):
        self.p = nav.new_context(viewport={"width": 1280, "height": 900}).new_page()
        self.p.set_default_timeout(8000)
        self.p.goto(URL)

    def boton(self, nombre):
        return self.p.get_by_role("button", name=nombre, exact=True)

    def registrarse(self, nombre, correo):
        self.boton("Crear una cuenta").click()
        self.p.get_by_label("Nombre").fill(nombre)
        self.p.get_by_label("Correo").fill(correo)
        self.p.get_by_label("Contraseña").fill(CLAVE)
        self.boton("Crear cuenta").click()
        expect(self.p.get_by_role("status")).to_contain_text("Cuenta creada")

    def entrar(self, correo, clave=CLAVE):
        self.p.get_by_label("Correo").fill(correo)
        self.p.get_by_label("Contraseña").fill(clave)
        self.boton("Iniciar sesión").click()
        expect(self.p.get_by_role("heading", name="Resumen de la operación")).to_be_visible()

    def abrir(self):
        self.p.reload()
        self.boton("Incidencias").click()
        self.p.get_by_label("Buscar por título").fill(TITULO)
        self.boton(TITULO).click()
        return self.p.get_by_role("dialog")

    def cerrar(self):
        self.boton("Cerrar ventana").click()


def escenario(nav):
    usuario, responsable, admin = Persona(nav), Persona(nav), Persona(nav)

    def u_registro():
        usuario.registrarse(*REPORTA)
        usuario.entrar(REPORTA[1])

    def u_reporta():
        usuario.boton("Nueva incidencia").click()
        usuario.p.get_by_label("Título", exact=True).fill(TITULO)
        usuario.p.get_by_label("Descripción").fill("No hay red")
        usuario.boton("Registrar incidencia").click()
        expect(usuario.p.get_by_role("status")).to_contain_text("Incidencia registrada")

    def u_edita():
        d = usuario.abrir()
        d.get_by_label("Descripción").fill("No hay red en el piso 2")
        d.get_by_role("button", name="Guardar cambios").click()
        expect(d).to_contain_text('descripción "No hay red" → "No hay red en el piso 2"')

    def u_limites():
        d = usuario.p.get_by_role("dialog")
        expect(d.get_by_role("button", name="Eliminar incidencia")).to_have_count(0)
        expect(d.get_by_label("Responsable")).to_have_count(0)
        usuario.cerrar()
        expect(usuario.boton("Usuarios")).to_have_count(0)

    def a_asigna():
        responsable.registrarse(*ATIENDE)
        admin.entrar(env["ADMIN_EMAIL"], env["ADMIN_PASSWORD"])
        d = admin.abrir()
        d.get_by_label("Responsable").select_option(label=ATIENDE[0])
        expect(d.get_by_role("status")).to_contain_text("Responsable asignado")
        expect(d).to_contain_text(f"Responsable: {ATIENDE[0]}")
        admin.cerrar()

    def r_encuentra():
        responsable.entrar(ATIENDE[1])
        responsable.boton("Incidencias").click()
        responsable.p.get_by_label("Todos los responsables").select_option(label=ATIENDE[0])
        expect(responsable.p.locator("tbody tr")).to_have_count(1)
        expect(responsable.p.locator("tbody")).to_contain_text(TITULO)

    def r_atiende():
        d = responsable.abrir()
        d.get_by_role("button", name="Iniciar atención").click()
        d.get_by_role("button", name="Marcar resuelta").click()
        expect(d).to_contain_text("Estado: en_proceso → resuelta")
        responsable.cerrar()

    def a_cierra():
        d = admin.abrir()
        d.get_by_role("button", name="Cerrar", exact=True).click()
        expect(d).to_contain_text("Estado: resuelta → cerrada")
        expect(d.get_by_label("Título")).to_be_disabled()
        expect(d.get_by_label("Responsable")).to_be_disabled()

    def a_reabre():
        d = admin.p.get_by_role("dialog")
        d.get_by_role("button", name="Reabrir").click()
        expect(d.get_by_label("Título")).to_be_enabled()
        admin.cerrar()

    def a_desactiva():
        admin.boton("Usuarios").click()
        for nombre, _ in (ATIENDE, REPORTA):
            fila = admin.p.get_by_role("row").filter(has_text=nombre)
            fila.get_by_role("button", name="Desactivar").click()
            fila.get_by_role("button", name="Confirmar").click()
            expect(fila).to_contain_text("Desactivado")
        responsable.p.reload()
        expect(responsable.p.get_by_role("heading", name="Iniciar sesión")).to_be_visible()

    def a_elimina():
        rojo = admin.abrir().locator("button.peligro")
        rojo.click()
        rojo.click()
        expect(admin.p.get_by_role("dialog")).to_have_count(0)

    return [
        ("CP-S10 usuario", "crea su cuenta e inicia sesión", u_registro),
        ("CP-S10 usuario", "reporta una incidencia", u_reporta),
        ("CP-S10 usuario", "corrige la descripción y ve el cambio en el historial", u_edita),
        ("CP-S10 usuario", "no puede eliminar, asignar ni administrar usuarios", u_limites),
        ("CP-S12 administrador", "asigna un responsable", a_asigna),
        ("CP-S11 responsable", "encuentra su incidencia con el filtro", r_encuentra),
        ("CP-S11 responsable", "la atiende y la marca como resuelta", r_atiende),
        ("CP-S12 administrador", "la cierra y queda bloqueada", a_cierra),
        ("CP-S12 administrador", "la reabre y vuelve a ser editable", a_reabre),
        ("CP-S12 administrador", "desactiva cuentas y se revocan sus sesiones", a_desactiva),
        ("CP-S12 administrador", "elimina la incidencia con confirmación", a_elimina),
    ]


fallos = 0
with sync_playwright() as pw:
    motor = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    nav = getattr(pw, motor).launch()
    print(f"[{motor}] versión {nav.version}")
    for caso, paso, accion in escenario(nav):
        try:
            accion()
            print(f"[{caso}] PASA  {paso}", flush=True)
        except Exception as e:  # se informa y se continúa con el resto
            fallos += 1
            print(f"[{caso}] FALLA {paso}: {str(e).splitlines()[0]}", flush=True)
    nav.close()
sys.exit(1 if fallos else 0)
