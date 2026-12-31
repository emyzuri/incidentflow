#!/usr/bin/env python3
"""Prueba de sistema, usabilidad y compatibilidad de la interfaz web (CP-S07 a CP-S09).

Uso (con el ambiente TEST levantado: bash run.sh test):
    pip install playwright && playwright install chromium firefox webkit
    python3 scripts/prueba_navegadores.py [chromium|firefox|webkit]

Crea una incidencia temporal en TEST y la elimina al terminar.
Sale con código 1 si alguna comprobación falla.
"""
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
env = dict(l.split("=", 1) for l in (RAIZ / "envs/test.env").read_text().splitlines() if "=" in l)
URL = f"http://localhost:{env['WEB_PORT']}"
fallos = 0


def paso(motor, nombre, accion):
    global fallos
    try:
        accion()
        print(f"[{motor}] PASA  {nombre}", flush=True)
    except Exception as e:  # se informa y se continúa con el resto
        fallos += 1
        print(f"[{motor}] FALLA {nombre}: {str(e).splitlines()[0]}", flush=True)


def probar(pw, motor):
    nav = getattr(pw, motor).launch()
    print(f"[{motor}] versión {nav.version}")
    p = nav.new_page(viewport={"width": 1280, "height": 800})
    p.set_default_timeout(8000)
    errores = []
    p.on("pageerror", lambda e: errores.append(str(e)))
    titulo = f"Prueba {motor} {int(time.time())}"
    enviar = p.locator("form button.principal")

    def acceso_erroneo():
        p.goto(URL)
        p.get_by_label("Correo").fill(env["ADMIN_EMAIL"])
        p.get_by_label("Contraseña").fill("clave-incorrecta")
        enviar.click()
        expect(p.get_by_role("status")).to_contain_text("incorrectas")

    def acceso():
        p.get_by_label("Contraseña").fill(env["ADMIN_PASSWORD"])
        enviar.click()
        expect(p.get_by_role("heading", name="Resumen de la operación")).to_be_visible()

    def sin_titulo():
        p.get_by_role("button", name="Incidencias", exact=True).click()
        p.get_by_role("button", name="Nueva incidencia").click()
        p.get_by_role("button", name="Registrar incidencia").click()
        assert not p.get_by_label("Título", exact=True).evaluate("e => e.checkValidity()")
        expect(p.get_by_role("dialog")).to_be_visible()

    def registrar():
        p.get_by_label("Título", exact=True).fill(titulo)
        p.get_by_role("button", name="Registrar incidencia").click()
        expect(p.get_by_role("status")).to_contain_text("Incidencia registrada")

    def buscar_y_atender():
        p.get_by_label("Buscar por título").fill(titulo)
        p.get_by_role("button", name=titulo).click()
        p.get_by_role("button", name="Iniciar atención").click()
        expect(p.get_by_role("dialog").get_by_role("status")).to_contain_text("Estado actualizado")
        expect(p.get_by_role("button", name="Marcar resuelta")).to_be_visible()

    def eliminar():
        rojo = p.get_by_role("dialog").locator("button.peligro")
        rojo.click()
        rojo.click()
        expect(p.get_by_role("dialog")).to_have_count(0)

    def usuarios():
        p.get_by_role("button", name="Usuarios", exact=True).click()
        expect(p.get_by_role("heading", name="Administración de usuarios")).to_be_visible()
        expect(p.locator("table")).to_have_count(1)

    def movil():
        p.set_viewport_size({"width": 390, "height": 844})
        for vista in ("Resumen", "Incidencias", "Usuarios"):
            p.get_by_role("button", name=vista, exact=True).click()
            p.wait_for_timeout(300)
            sobra = p.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert sobra <= 1, f"{vista}: desborda {sobra}px"

    def salir():
        p.get_by_role("button", name="Cerrar sesión").click()
        expect(p.get_by_role("heading", name="Iniciar sesión")).to_be_visible()

    def consola():
        assert not errores, errores[0]

    for nombre, accion in [
        ("credenciales erróneas muestran un mensaje", acceso_erroneo), ("inicio de sesión", acceso),
        ("formulario sin título no se envía", sin_titulo), ("registrar incidencia", registrar),
        ("buscar, abrir e iniciar atención", buscar_y_atender), ("eliminar con confirmación", eliminar),
        ("menú Usuarios", usuarios), ("móvil 390 px sin desborde horizontal", movil),
        ("cerrar sesión", salir), ("sin errores JavaScript", consola),
    ]:
        paso(motor, nombre, accion)
    nav.close()


with sync_playwright() as pw:
    for m in sys.argv[1:] or ["chromium", "firefox", "webkit"]:
        probar(pw, m)
sys.exit(1 if fallos else 0)
