#!/usr/bin/env python3
"""Genera docs/informe_tecnico.pdf a partir de docs/informe_tecnico.html.

Uso: pip install playwright && playwright install chromium && python3 scripts/generar_pdf.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

docs = Path(__file__).resolve().parent.parent / "docs"
with sync_playwright() as pw:
    nav = pw.chromium.launch()
    p = nav.new_page()
    p.goto((docs / "informe_tecnico.html").as_uri(), wait_until="load")
    p.pdf(path=docs / "informe_tecnico.pdf", prefer_css_page_size=True, print_background=True)
    nav.close()
print("Generado docs/informe_tecnico.pdf")
