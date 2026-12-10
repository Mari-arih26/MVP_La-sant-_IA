"""
Generador de Documentos Oficiales en PDF para Organigramas de La Santé.
Incluye membrete institucional, sello digital de aprobación y hash de verificación.
"""
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable
from config import EXPORTS_DIR, COLOR_PRIMARY, COLOR_SECONDARY, NIVEL_LS_COLORS

def generar_pdf_aprobacion_organigrama(
    version: str,
    area_alcance: str,
    solicitado_por: str,
    aprobado_por: str,
    cargo_aprobador: str,
    fecha_aprobacion: str,
    hash_verificacion: str,
    cargos_data: List[Dict[str, Any]]
) -> str:
    """
    Genera un PDF oficial con sello de aprobación digital de La Santé.
    Retorna la ruta absoluta del archivo generado.
    """
    timestamp_filename = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_version = version.replace(".", "_")
    filename = f"Organigrama_Oficial_LaSante_{safe_version}_{timestamp_filename}.pdf"
    pdf_path = EXPORTS_DIR / filename

    # Orientación horizontal para organigrama
    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=landscape(letter),
        rightMargin=30,
        leftMargin=30,
        topMargin=30,
        bottomMargin=30
    )

    styles = getSampleStyleSheet()
    
    # Estilos personalizados
    style_empresa = ParagraphStyle(
        'EmpresaTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor(COLOR_PRIMARY),
        leading=16
    )
    
    style_subtitulo = ParagraphStyle(
        'Subtitulo',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor("#475569"),
        leading=12
    )

    style_doc_controlado = ParagraphStyle(
        'DocControlado',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        textColor=colors.HexColor("#DC2626"),
        alignment=2, # Derecha
        leading=10
    )

    style_th = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        textColor=colors.white,
        alignment=1, # Centrado
        leading=10
    )

    style_td = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        textColor=colors.HexColor("#0F172A"),
        leading=9.5
    )

    style_td_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        textColor=colors.HexColor("#0F172A"),
        leading=9.5
    )

    elements = []

    # 1. Encabezado Institucional
    header_data = [
        [
            Paragraph("<b>LABORATORIOS LA SANTÉ S.A.</b><br/><font color='#004B87'>Dirección de Talento Humano y Compensación</font>", style_empresa),
            Paragraph(f"<b>DOCUMENTO CONTROLADO</b><br/>Código: TH-ORG-2026<br/>Versión Oficial: <b>{version}</b>", style_doc_controlado)
        ]
    ]
    header_table = Table(header_data, colWidths=[500, 240])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor(COLOR_PRIMARY), spaceAfter=10))

    # 2. Título del Documento y Metadatos
    elements.append(Paragraph(f"<b>ESTRUCTURA Y ORGANIGRAMA OFICIAL — {area_alcance.upper()}</b>", ParagraphStyle('TitleH1', fontName='Helvetica-Bold', fontSize=12, textColor=colors.HexColor(COLOR_PRIMARY))))
    elements.append(Spacer(1, 4))
    elements.append(Paragraph(f"Fecha de Emisión: <b>{fecha_aprobacion}</b> | Solicitado por: <b>{solicitado_por}</b>", style_subtitulo))
    elements.append(Spacer(1, 10))

    # 3. Sello Digital de Aprobación (Reemplaza la firma física y escaneo)
    sello_text = f"""
    <b>CERTIFICADO DE APROBACIÓN DIGITAL Y CONTROL DE CALIDAD</b><br/>
    El presente organigrama ha sido formalmente revisado y validado a través de la plataforma de Estructura Organizacional de La Santé.<br/>
    <b>Aprobado por:</b> {aprobado_por} ({cargo_aprobador}) &nbsp;&nbsp;|&nbsp;&nbsp; <b>Fecha y Hora:</b> {fecha_aprobacion}<br/>
    <b>Firma Electrónica / Hash SHA-256:</b> <font face="Courier" size="7" color="#004B87">{hash_verificacion}</font><br/>
    <i>Este documento digital tiene plena validez institucional y auditora conforme a los procedimientos internos de Talento Humano y Calidad (BPM/GMP).</i>
    """
    
    style_sello = ParagraphStyle('SelloP', fontName='Helvetica', fontSize=7.5, leading=11, textColor=colors.HexColor("#1E293B"))
    sello_table = Table([[Paragraph(sello_text, style_sello)]], colWidths=[740])
    sello_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1.5, colors.HexColor("#3B82F6")),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    elements.append(sello_table)
    elements.append(Spacer(1, 12))

    # 4. Tabla Detallada de Posiciones y Ocupantes
    col_widths = [70, 140, 100, 100, 190, 70, 70]
    table_data = [[
        Paragraph("Código", style_th),
        Paragraph("Cargo", style_th),
        Paragraph("Área", style_th),
        Paragraph("Nivel LS", style_th),
        Paragraph("Colaboradores / Ocupantes", style_th),
        Paragraph("Headcount", style_th),
        Paragraph("Reporta A", style_th),
    ]]

    for c in cargos_data:
        ocupantes_str = ""
        total_oc = c.get("total_ocupantes", 0)
        ocupantes_list = c.get("ocupantes", [])
        
        if total_oc == 0:
            ocupantes_str = "<font color='#DC2626'><b>[VACANTE]</b></font>"
        else:
            nombres = [f"• {o.get('nombre_completo', '')} ({o.get('antiguedad', {}).get('texto', '')})" for o in ocupantes_list]
            ocupantes_str = "<br/>".join(nombres)

        table_data.append([
            Paragraph(c.get("id", ""), style_td_bold),
            Paragraph(c.get("nombre_cargo", ""), style_td_bold),
            Paragraph(c.get("area", ""), style_td),
            Paragraph(c.get("nivel_ls", ""), style_td),
            Paragraph(ocupantes_str, style_td),
            Paragraph(f"{total_oc} pax", style_td),
            Paragraph(c.get("nombre_cargo_superior") or c.get("reporta_a") or "—", style_td),
        ])

    data_table = Table(table_data, colWidths=col_widths, repeatRows=1)
    data_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor(COLOR_PRIMARY)),
        ('ALIGN', (0,0), (-1,0), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))

    elements.append(data_table)

    # Construir PDF
    doc.build(elements)
    return str(pdf_path)
