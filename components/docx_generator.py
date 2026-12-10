"""
Generador de Documentos Word (.docx) para Descripciones de Cargo oficiales de La Santé.
"""
from datetime import datetime
from pathlib import Path
from typing import Dict, Any
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from config import EXPORTS_DIR

def set_cell_background(cell, hex_color):
    """Establece color de fondo de una celda en python-docx."""
    shading_elm = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading_elm)

def generar_docx_descripcion_cargo(cargo_info: Dict[str, Any], descripcion_data: Dict[str, Any]) -> str:
    """
    Genera un archivo Word (.docx) formal con el formato estándar de La Santé.
    Retorna la ruta absoluta del archivo generado.
    """
    doc = Document()
    
    # Configuración de márgenes
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)

    # 1. Encabezado Institucional
    header_table = doc.add_table(rows=1, cols=2)
    header_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    header_table.autofit = False

    cell_left = header_table.cell(0, 0)
    cell_right = header_table.cell(0, 1)
    cell_left.width = Inches(4.5)
    cell_right.width = Inches(2.2)

    p_logo = cell_left.paragraphs[0]
    run_empresa = p_logo.add_run("LABORATORIOS LA SANTÉ S.A.\n")
    run_empresa.bold = True
    run_empresa.font.size = Pt(13)
    run_empresa.font.color.rgb = RGBColor(0, 75, 135) # #004B87

    run_sub = p_logo.add_run("Dirección de Talento Humano y Compensación\nDESCRIPCIÓN Y PERFIL DE CARGO")
    run_sub.font.size = Pt(10)
    run_sub.font.color.rgb = RGBColor(71, 85, 105)

    p_doc = cell_right.paragraphs[0]
    p_doc.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run_ctrl = p_doc.add_run("DOCUMENTO CONTROLADO\n")
    run_ctrl.bold = True
    run_ctrl.font.size = Pt(9)
    run_ctrl.font.color.rgb = RGBColor(220, 38, 38)

    version_str = descripcion_data.get("version_doc", "v1.0")
    run_ver = p_doc.add_run(f"Código: DC-{cargo_info.get('id', 'LS')}\nVersión: {version_str}\nFecha: {datetime.now().strftime('%Y-%m-%d')}")
    run_ver.font.size = Pt(8.5)
    run_ver.font.color.rgb = RGBColor(100, 116, 139)

    doc.add_paragraph().paragraph_format.space_after = Pt(10)

    # 2. Tabla de Identificación del Cargo
    id_table = doc.add_table(rows=4, cols=2)
    id_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    # Formato de celdas
    filas = [
        ("Nombre del Cargo:", cargo_info.get("nombre_cargo", "N/D"), "Código Posición:", cargo_info.get("id", "N/D")),
        ("Área / Gerencia:", cargo_info.get("area", "N/D"), "Nivel LS:", cargo_info.get("nivel_ls", "N/D")),
        ("Reporta Inmediato A:", cargo_info.get("nombre_cargo_superior") or cargo_info.get("reporta_a") or "Dirección General", "Sede / Ubicación:", "Bogotá / Regional"),
        ("Tipo de Posición:", "Planta Regular / Permanente", "Elaborado / Revisado por:", descripcion_data.get("autor", "Talento Humano"))
    ]

    table_data = [
        [("Nombre del Cargo:", True), (cargo_info.get("nombre_cargo", "N/D"), False), ("Código:", True), (cargo_info.get("id", "N/D"), False)],
        [("Área Organizacional:", True), (cargo_info.get("area", "N/D"), False), ("Nivel LS:", True), (cargo_info.get("nivel_ls", "N/D"), False)],
        [("Reporta Directamente A:", True), (cargo_info.get("nombre_cargo_superior") or cargo_info.get("reporta_a") or "Máxima Autoridad", False), ("Sede:", True), ("Planta / Corporativo", False)],
    ]

    id_t = doc.add_table(rows=len(table_data), cols=4)
    id_t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for r_idx, row in enumerate(table_data):
        for c_idx, (text, is_label) in enumerate(row):
            cell = id_t.cell(r_idx, c_idx)
            p = cell.paragraphs[0]
            run = p.add_run(text)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.space_before = Pt(2)
            if is_label:
                run.bold = True
                run.font.size = Pt(8.5)
                run.font.color.rgb = RGBColor(0, 75, 135)
                set_cell_background(cell, "F1F5F9")
            else:
                run.font.size = Pt(8.5)
                set_cell_background(cell, "FFFFFF")

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # Función auxiliar para secciones
    def agregar_seccion(titulo, contenido):
        p_tit = doc.add_paragraph()
        p_tit.paragraph_format.space_before = Pt(10)
        p_tit.paragraph_format.space_after = Pt(4)
        run_tit = p_tit.add_run(titulo.upper())
        run_tit.bold = True
        run_tit.font.size = Pt(10)
        run_tit.font.color.rgb = RGBColor(0, 75, 135)

        p_con = doc.add_paragraph()
        p_con.paragraph_format.space_after = Pt(6)
        p_con.paragraph_format.line_spacing = 1.15
        run_con = p_con.add_run(contenido or "No definido.")
        run_con.font.size = Pt(9.5)
        run_con.font.color.rgb = RGBColor(30, 41, 59)

    # 3. Contenido de la Descripción
    agregar_seccion("1. Propósito y Misión del Cargo", descripcion_data.get("mision", cargo_info.get("mision", "")))
    agregar_seccion("2. Responsabilidades y Funciones Principales", descripcion_data.get("responsabilidades", ""))
    agregar_seccion("3. Requisitos Académicos y Formación", descripcion_data.get("formacion_academica", cargo_info.get("requisitos_educacion", "")))
    agregar_seccion("4. Experiencia Laboral Requerida", descripcion_data.get("experiencia", cargo_info.get("experiencia_minima", "")))
    agregar_seccion("5. Competencias Técnicas y de Calidad Farmacéutica", descripcion_data.get("competencias_tecnicas", cargo_info.get("competencias_clave", "")))
    agregar_seccion("6. Competencias Organizacionales La Santé", descripcion_data.get("competencias_organizacionales", "Orientación al Resultado, Calidad y Rigor Técnico, Trabajo Colaborativo, Compromiso Ético."))
    if descripcion_data.get("indicadores_gestion"):
        agregar_seccion("7. Indicadores Clave de Gestión (KPIs)", descripcion_data.get("indicadores_gestion", ""))

    # 4. Cuadro de Firmas de Control y Aprobación
    doc.add_paragraph().paragraph_format.space_before = Pt(20)
    sig_table = doc.add_table(rows=2, cols=3)
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    headers_sig = ["Elaborado por (Talento Humano)", "Revisado por (Jefatura de Área)", "Aprobado por (Gerencia / Calidad)"]
    for c_idx, title in enumerate(headers_sig):
        cell_h = sig_table.cell(0, c_idx)
        p = cell_h.paragraphs[0]
        r = p.add_run(title)
        r.bold = True
        r.font.size = Pt(8)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_cell_background(cell_h, "F1F5F9")
        
        cell_b = sig_table.cell(1, c_idx)
        cell_b.width = Inches(2.2)
        p_b = cell_b.paragraphs[0]
        p_b.add_run("\n\nFirma: _________________________\nFecha: _________________________")
        p_b.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Guardar
    safe_name = cargo_info.get("id", "cargo").replace(" ", "_")
    filename = f"Descripcion_Cargo_{safe_name}_{version_str}.docx"
    file_path = EXPORTS_DIR / filename
    doc.save(str(file_path))
    return str(file_path)
