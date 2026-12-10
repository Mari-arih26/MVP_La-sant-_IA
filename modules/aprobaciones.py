"""
Módulo de Gestión de Aprobaciones Digitales, Firmas y Control de Versiones de La Santé.
Elimina el proceso manual de imprimir, firmar en físico y escanear.
"""
import streamlit as st
from datetime import datetime
from database import (
    get_historial_aprobaciones,
    crear_solicitud_aprobacion,
    firmar_y_aprobar_version,
    get_todos_los_cargos,
    get_cargo_por_id
)
from components.pdf_generator import generar_pdf_aprobacion_organigrama
from config import ESTADOS_APROBACION, COLOR_PRIMARY

def render_modulo_aprobaciones():
    st.markdown("""
        <div style="margin-bottom: 20px;">
            <h2 style="color: #004B87; margin-bottom: 4px;">✅ Flujo Digital de Aprobación y Auditoría (Cero Papel)</h2>
            <p style="color: #64748B; font-size: 14px;">
                Sustituya las firmas manuscritas y el escaneo por <b>aprobaciones digitales con sellado criptográfico (SHA-256)</b> 
                y trazabilidad para auditorías de calidad (BPM/GMP/ISO).
            </p>
        </div>
    """, unsafe_allow_html=True)

    historial = get_historial_aprobaciones()

    # Pestañas de Aprobación
    tab_actual, tab_nueva_solicitud, tab_historial = st.tabs([
        "📜 Versión Vigente Oficial",
        "✍️ Solicitar y Firmar Nueva Versión",
        "📂 Historial de Versiones y Auditoría"
    ])

    with tab_actual:
        if not historial:
            st.info("Aún no hay versiones oficiales registradas. Puede crear y firmar una en la pestaña 'Solicitar y Firmar'.")
        else:
            ultima = historial[0]
            st.markdown(f"""
                <div style="background:#F0FDF4; border:1.5px solid #22C55E; border-radius:10px; padding:20px; margin-bottom:20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <span style="background:#DCFCE7; color:#166534; font-weight:700; padding:4px 10px; border-radius:6px; font-size:12px;">
                                {ultima['estado'].upper()}
                            </span>
                            <h3 style="margin-top:8px; color:#15803D;">Versión Oficial Vigente: {ultima['version']}</h3>
                            <p style="color:#166534; font-size:13px; margin-bottom:4px;">
                                <b>Área / Alcance:</b> {ultima['area_alcance']} &nbsp;|&nbsp; 
                                <b>Fecha de Aprobación:</b> {ultima['fecha_aprobacion'] or 'Pendiente'}
                            </p>
                            <p style="color:#166534; font-size:13px;">
                                <b>Aprobado por:</b> {ultima['aprobado_por'] or 'Sin firmar'} ({ultima['cargo_aprobador'] or 'N/D'})
                            </p>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:11px; color:#475569; font-weight:bold; margin-bottom:4px;">SELLO CRIPTOGRÁFICO SHA-256</div>
                            <code style="font-size:10px; background:#FFFFFF; padding:6px 10px; border-radius:4px; border:1px solid #CBD5E1; color:#0F172A; display:block; max-width:320px; word-break:break-all;">
                                {ultima['hash_verificacion'] or 'EN PROCESO'}
                            </code>
                        </div>
                    </div>
                    <div style="margin-top:14px; padding-top:10px; border-top:1px dashed #86EFAC; font-size:12.5px; color:#14532D;">
                        <b>Notas del Cambio:</b> {ultima['comentarios_cambios'] or 'Sin comentarios'}
                    </div>
                </div>
            """, unsafe_allow_html=True)

            # Botón para descargar el PDF sellado si existe
            if ultima.get("archivo_pdf"):
                try:
                    with open(ultima["archivo_pdf"], "rb") as f:
                        pdf_bytes = f.read()
                    st.download_button(
                        label="📄 Descargar PDF Oficial con Sello de Aprobación Digital",
                        data=pdf_bytes,
                        file_name=f"Organigrama_Oficial_LaSante_{ultima['version']}.pdf",
                        mime="application/pdf",
                        type="primary"
                    )
                except Exception:
                    st.warning("El archivo PDF asociado se encuentra en generación o fue movido.")
            else:
                if st.button("🔄 Generar PDF Oficial con Sello Digital ahora"):
                    with st.spinner("Generando documento oficial en PDF..."):
                        cargos_raw = get_todos_los_cargos()
                        cargos_enriquecidos = [get_cargo_por_id(c["id"]) for c in cargos_raw]
                        pdf_path = generar_pdf_aprobacion_organigrama(
                            version=ultima["version"],
                            area_alcance=ultima["area_alcance"],
                            solicitado_por=ultima["solicitado_por"],
                            aprobado_por=ultima["aprobado_por"] or "Dirección General",
                            cargo_aprobador=ultima["cargo_aprobador"] or "Comité Ejecutivo",
                            fecha_aprobacion=ultima["fecha_aprobacion"] or datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                            hash_verificacion=ultima["hash_verificacion"] or "PENDIENTE",
                            cargos_data=cargos_enriquecidos
                        )
                        firmar_y_aprobar_version(
                            aprobacion_id=ultima["id"],
                            aprobado_por=ultima["aprobado_por"] or "Dirección General",
                            cargo_aprobador=ultima["cargo_aprobador"] or "Comité Ejecutivo",
                            archivo_pdf=pdf_path
                        )
                    st.success("¡PDF Oficial generado exitosamente con sello digital!")
                    st.rerun()

    with tab_nueva_solicitud:
        st.markdown("#### 📝 Crear y Aprobar Nueva Versión del Organigrama")
        st.caption("Utilice este formulario cada vez que se modifiquen cargos, ocupantes o líneas de reporte en La Santé.")

        with st.form("form_nueva_version"):
            col_v1, col_v2 = st.columns(2)
            with col_v1:
                sig_version = f"v{len(historial) + 1}.0" if historial else "v1.0"
                version_input = st.text_input("Código de Versión:", value=sig_version, help="Ejemplo: v1.1, v2.0")
                alcance_input = st.text_input("Área o Alcance:", value="Estructura General La Santé", help="Indique si aplica a toda la empresa o a una gerencia específica.")
            with col_v2:
                solicitado_por_input = st.text_input("Solicitado / Preparado por:", value="Talento Humano y Compensación")
                comentarios_input = st.text_area("Justificación / Descripción de los cambios:", placeholder="Ej: Creación del nuevo cargo de Especialista en Validaciones y actualización de la fuerza de ventas regional Bogotá.")

            st.markdown("---")
            st.markdown("##### 🔐 Panel de Validación y Firma Electrónica")
            col_f1, col_f2 = st.columns(2)
            with col_f1:
                aprobador_nombre = st.text_input("Nombre de quien Aprueba:", value="Carlos Alberto Restrepo Gómez")
            with col_f2:
                aprobador_cargo = st.selectbox(
                    "Cargo de quien Aprueba:",
                    ["Dirección General", "Dirección de Talento Humano", "Dirección Técnica y Calidad", "Comité Ejecutivo"]
                )

            st.info("⚠️ Al hacer clic en **'Aprobar y Emitir Sello Digital'**, el sistema congelará la estructura actual, generará el Hash SHA-256 inmutable de auditoría y producirá el PDF oficial firmado.")

            submitted = st.form_submit_button("🛡️ Aprobar y Emitir Sello Digital (Cero Papel)", type="primary")

        if submitted:
            if not version_input or not aprobado_nombre:
                st.error("Por favor complete el número de versión y el nombre del aprobador.")
            else:
                with st.spinner("Procesando firma electrónica y generando documento controlado..."):
                    # 1. Crear solicitud
                    sol_id = crear_solicitud_aprobacion(
                        version=version_input.strip(),
                        area_alcance=alcance_input.strip(),
                        solicitado_por=solicitado_por_input.strip(),
                        comentarios=comentarios_input.strip()
                    )
                    
                    # 2. Generar PDF oficial
                    cargos_raw = get_todos_los_cargos()
                    cargos_enriquecidos = [get_cargo_por_id(c["id"]) for c in cargos_raw]
                    fecha_ahora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

                    # Generar hash preliminar para el PDF
                    sello_raw = f"LA_SANTE|{sol_id}|{aprobador_nombre}|{aprobador_cargo}|{fecha_ahora}"
                    import hashlib
                    hash_val = hashlib.sha256(sello_raw.encode("utf-8")).hexdigest().upper()

                    pdf_path = generar_pdf_aprobacion_organigrama(
                        version=version_input.strip(),
                        area_alcance=alcance_input.strip(),
                        solicitado_por=solicitado_por_input.strip(),
                        aprobado_por=aprobador_nombre.strip(),
                        cargo_aprobador=aprobador_cargo,
                        fecha_aprobacion=fecha_ahora,
                        hash_verificacion=hash_val,
                        cargos_data=cargos_enriquecidos
                    )

                    # 3. Guardar en base de datos
                    firmar_y_aprobar_version(
                        aprobacion_id=sol_id,
                        aprobado_por=aprobador_nombre.strip(),
                        cargo_aprobador=aprobador_cargo,
                        archivo_pdf=pdf_path
                    )

                st.success(f"✅ ¡La versión {version_input} ha sido Aprobada Digitalmente con éxito!")
                st.balloons()
                st.rerun()

    with tab_historial:
        st.markdown("#### 🗄️ Historial de Versiones y Auditorías de Calidad")
        if not historial:
            st.info("No hay historial de versiones previas.")
        else:
            for item in historial:
                with st.expander(f"📌 Versión {item['version']} — {item['area_alcance']} ({item['fecha_aprobacion'] or item['fecha_solicitud']})"):
                    st.write(f"**Estado:** `{item['estado']}`")
                    st.write(f"**Solicitado por:** {item['solicitado_por']}")
                    st.write(f"**Aprobado por:** {item.get('aprobado_por') or 'N/D'} ({item.get('cargo_aprobador') or 'N/D'})")
                    st.write(f"**Fecha:** {item.get('fecha_aprobacion') or item.get('fecha_solicitud')}")
                    st.write(f"**Comentarios del cambio:** {item.get('comentarios_cambios') or 'Sin comentarios'}")
                    st.code(f"HASH SHA-256: {item.get('hash_verificacion') or 'N/A'}", language="text")
                    
                    if item.get("archivo_pdf"):
                        try:
                            with open(item["archivo_pdf"], "rb") as f:
                                pdf_bytes = f.read()
                            st.download_button(
                                label=f"📥 Descargar PDF {item['version']}",
                                data=pdf_bytes,
                                file_name=f"Organigrama_LaSante_{item['version']}.pdf",
                                mime="application/pdf",
                                key=f"btn_dl_{item['id']}"
                            )
                        except Exception:
                            st.caption("Archivo PDF no disponible en disco.")
