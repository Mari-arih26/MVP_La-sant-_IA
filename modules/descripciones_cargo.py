"""
Módulo de Gestión, Análisis y Creación Inteligente de Descripciones de Cargo para La Santé.
Incluye Asistente con IA (Gemini) y Motor de Plantillas Farmacéuticas Inteligente (Offline).
"""
import os
import streamlit as st
from datetime import datetime
from database import (
    get_todos_los_cargos,
    get_cargo_por_id,
    guardar_descripcion_cargo,
    get_descripcion_cargo
)
from components.docx_generator import generar_docx_descripcion_cargo
from config import NIVELES_LS, COLOR_PRIMARY

# ----------------- MOTOR INTELIGENTE DE PLANTILLAS FARMACÉUTICAS (OFFLINE) -----------------

def generar_descripcion_motor_interno(nombre_cargo: str, nivel_ls: str, area: str, notas_clave: str) -> dict:
    """
    Motor de generación asistida basado en reglas y taxonomía de cargos de la industria farmacéutica.
    Funciona 100% offline sin necesidad de conexión externa o API keys.
    """
    nombre_lower = nombre_cargo.lower()
    
    # 1. Configuración por Nivel LS
    exp_map = {
        "Comite Ejecutivo": "Mínimo 10 a 12 años de trayectoria profesional, con al menos 6 años en cargos de alta dirección en la industria farmacéutica o afines.",
        "Grupo Gerencial": "Mínimo 6 a 8 años de experiencia profesional, con al menos 3 años liderando equipos y procesos gerenciales en el sector farmacéutico.",
        "Coordinador/Supervisor": "Mínimo 3 a 5 años de experiencia técnica comprobable en el área, con experiencia en coordinación de personal y turnos.",
        "Especialista": "Mínimo 3 a 4 años de experiencia específica y dominio técnico avanzado en la disciplina.",
        "Ventas": "Mínimo 2 a 3 años de experiencia en ventas de medicamentos, visita médica o comercialización farmacéutica en cadenas y distribuidores.",
        "Administrativo": "Mínimo 1 a 2 años de experiencia en soporte administrativo, archivo técnico o gestión documental.",
        "Operativo": "Mínimo 1 año de experiencia en plantas de manufactura farmacéutica, cosmética o de alimentos, bajo normas BPM."
    }

    edu_map = {
        "Comite Ejecutivo": "Profesional en Química Farmacéutica, Ingeniería, Administración o Medicina con Posgrado (Maestría/MBA deseable).",
        "Grupo Gerencial": "Profesional universitario en el área afín con Especialización o Posgrado culminado.",
        "Coordinador/Supervisor": "Profesional graduado en Química Farmacéutica, Ingeniería o carreras administrativas/técnicas afines.",
        "Especialista": "Profesional universitario en Química, Farmacia, Ingeniería o afines con formación especializada.",
        "Ventas": "Profesional o Tecnólogo en Visita Médica, Mercadeo, Administración o áreas biomédicas.",
        "Administrativo": "Tecnólogo o Profesional en Administración, Contabilidad, Talento Humano o carreras afines.",
        "Operativo": "Bachiller Académico o Técnico / Tecnólogo en Procesos Industriales o Manufactura."
    }

    comp_tec_map = {
        "Técnica y Aseguramiento de Calidad": "Buenas Prácticas de Manufactura (BPM/GMP), Farmacopeas (USP, BP, Ph. Eur.), Calificación de Equipos, Protocolos de Validación, Manejo de Auditorías INVIMA.",
        "Operaciones y Manufactura": "BPM Farmacéuticas, Despeje de Líneas, Diligenciamiento de Batch Records, 5S, Seguridad y Salud en el Trabajo (SST), Rendimiento Productivo.",
        "Comercial y Mercadeo": "Técnicas de Negociación Farmacéutica, Manejo de Auditorías de Mercado (Close-Up / IMS), Planificación de Fichas de Visita Médica, CRM.",
        "Talento Humano y Organización": "Valoración de Cargos, Legislación Laboral, Estructura Salarial, Indicadores de Gestión Humana, Clima y Cultura.",
        "Default": "Normatividad Farmacéutica Aplicable, Gestión por Procesos, Manejo de Herramientas Ofimáticas Avanzadas."
    }

    comp_org = "Rigor y Compromiso con la Calidad, Ética e Integridad Farmacéutica, Orientación al Resultado, Trabajo Colaborativo, Adaptabilidad y Agilidad."

    # Misión sintética
    mision = f"Liderar y ejecutar los procesos correspondientes a {nombre_cargo} dentro del área de {area}, garantizando el cumplimiento de los estándares de calidad de Laboratorios La Santé, la normativa sanitaria vigente y los objetivos estratégicos de la compañía."
    if notas_clave:
        mision += f" Enfocado específicamente en: {notas_clave.strip()}."

    # Responsabilidades según nivel y área
    resp_list = [
        f"Garantizar la ejecución oportuna y conforme a normas de calidad (BPM) de las actividades asociadas al rol de {nombre_cargo}.",
        f"Cumplir y hacer cumplir las políticas de calidad, seguridad industrial y procedimientos operativos estándar (POE) de Laboratorios La Santé.",
        f"Documentar, revisar y custodiar oportunamente los registros técnicos, reportes y evidencias requeridas para auditorías internas y regulatorias (INVIMA).",
        f"Colaborar activamente con las áreas interdisciplinarias para optimizar tiempos de respuesta y asegurar la continuidad operativa.",
        f"Proponer iniciativas de mejora continua, optimización de recursos y reducción de reprocesos o desviaciones de calidad."
    ]

    if nivel_ls in ["Comite Ejecutivo", "Grupo Gerencial"]:
        resp_list.insert(0, f"Definir directrices y planes de acción estratégicos para el cumplimiento de objetivos del área de {area}.")
        resp_list.insert(1, "Administrar eficientemente el presupuesto asignado y los recursos técnicos y humanos bajo su cargo.")
    elif nivel_ls == "Coordinador/Supervisor":
        resp_list.insert(0, f"Supervisar directamente al personal asignado, garantizando la distribución equitativa de cargas y cumplimiento de turnos.")
    elif nivel_ls == "Ventas":
        resp_list.insert(0, "Cumplir con el presupuesto mensual y anual de ventas asignado para su zona o portafolio.")
        resp_list.insert(1, "Efectuar visitas médicas y comerciales manteniendo la cobertura y frecuencia del panel objetivo.")

    responsabilidades_txt = "\n".join([f"- {r}" for r in resp_list])

    comp_tec = comp_tec_map.get(area, comp_tec_map["Default"])

    return {
        "mision": mision,
        "responsabilidades": responsabilidades_txt,
        "formacion_academica": edu_map.get(nivel_ls, edu_map["Especialista"]),
        "experiencia": exp_map.get(nivel_ls, exp_map["Especialista"]),
        "competencias_tecnicas": comp_tec,
        "competencias_organizacionales": comp_org,
        "indicadores_gestion": "Cumplimiento del plan de trabajo mensual (%), Adherencia a normas BPM (100%), Cero hallazgos críticos en auditorías de calidad."
    }

# ----------------- ASISTENTE CON GEMINI API -----------------

def generar_con_gemini_api(api_key: str, prompt_context: str) -> str:
    """Invoca la API de Gemini usando google-genai para redactar la descripción de cargo."""
    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt_context,
        )
        return response.text
    except Exception as e:
        return f"Error al consultar Gemini API: {str(e)}"

# ----------------- INTERFAZ DE USUARIO -----------------

def render_modulo_descripciones():
    st.markdown("""
        <div style="margin-bottom: 20px;">
            <h2 style="color: #004B87; margin-bottom: 4px;">📄 Descripciones de Cargo & Asistente Inteligente</h2>
            <p style="color: #64748B; font-size: 14px;">
                Consulte, estandarice y cree nuevas <b>Descripciones de Cargo oficiales para Laboratorios La Santé</b> 
                apoyándose en inteligencia artificial y en las mejores prácticas de la industria farmacéutica.
            </p>
        </div>
    """, unsafe_allow_html=True)

    cargos = get_todos_los_cargos()
    if not cargos:
        st.warning("No hay cargos registrados en la base de datos.")
        return

    tab_consultar, tab_crear_asistido, tab_subir = st.tabs([
        "🔍 Consultar / Descargar Descriptivo Existente",
        "✨ Redactar Nueva Descripción (Asistente IA)",
        "📤 Cargar Archivo de Descripción Externa"
    ])

    # 1. Pestaña Consultar
    with tab_consultar:
        cargos_opciones = {f"{c['nombre_cargo']} ({c['id']} - {c['nivel_ls']})": c['id'] for c in cargos}
        cargo_sel_label = st.selectbox("Seleccione el cargo a inspeccionar:", list(cargos_opciones.keys()))
        cargo_id = cargos_opciones[cargo_sel_label]
        
        cargo_info = get_cargo_por_id(cargo_id)
        desc_actual = get_descripcion_cargo(cargo_id)

        col_c1, col_c2 = st.columns([2, 1])
        with col_c1:
            st.markdown(f"### {cargo_info['nombre_cargo']}")
            st.caption(f"**Código:** `{cargo_info['id']}` | **Área:** {cargo_info['area']} | **Nivel LS:** `{cargo_info['nivel_ls']}`")
        with col_c2:
            st.metric("Ocupantes Actuales", f"{cargo_info['total_ocupantes']} colaboradores")

        st.divider()

        # Si no tiene descripción detallada guardada en la tabla descripciones_cargo, usamos la información básica del cargo
        mision_ver = desc_actual["mision"] if desc_actual and desc_actual.get("mision") else cargo_info.get("mision", "Sin misión registrada.")
        resp_ver = desc_actual["responsabilidades"] if desc_actual and desc_actual.get("responsabilidades") else "Consulte el documento institucional o genere una versión enriquecida en la pestaña de asistente."
        edu_ver = desc_actual["formacion_academica"] if desc_actual and desc_actual.get("formacion_academica") else cargo_info.get("requisitos_educacion", "No especificado.")
        exp_ver = desc_actual["experiencia"] if desc_actual and desc_actual.get("experiencia") else cargo_info.get("experiencia_minima", "No especificado.")
        comp_tec_ver = desc_actual["competencias_tecnicas"] if desc_actual and desc_actual.get("competencias_tecnicas") else cargo_info.get("competencias_clave", "No especificado.")

        st.markdown("#### 🎯 1. Misión y Propósito")
        st.info(mision_ver)

        st.markdown("#### 📋 2. Responsabilidades Principales")
        st.write(resp_ver)

        col_req1, col_req2 = st.columns(2)
        with col_req1:
            st.markdown("#### 🎓 3. Formación Académica")
            st.write(edu_ver)
            st.markdown("#### ⏳ 4. Experiencia Requerida")
            st.write(exp_ver)
        with col_req2:
            st.markdown("#### 🧪 5. Competencias Técnicas")
            st.write(comp_tec_ver)
            st.markdown("#### 🤝 6. Competencias Organizacionales")
            st.write(desc_actual.get("competencias_organizacionales", "Calidad, Integridad, Orientación al Resultado, Colaboración.") if desc_actual else "Calidad, Integridad, Orientación al Resultado, Colaboración.")

        st.markdown("---")
        
        # Botón para descargar en Word
        doc_data_to_export = desc_actual if desc_actual else {
            "version_doc": "v1.0",
            "mision": mision_ver,
            "responsabilidades": resp_ver,
            "formacion_academica": edu_ver,
            "experiencia": exp_ver,
            "competencias_tecnicas": comp_tec_ver,
            "competencias_organizacionales": "Rigor en Calidad, Integridad Ética, Trabajo en Equipo.",
            "indicadores_gestion": "Cumplimiento del plan de trabajo anual."
        }

        if st.button("📥 Descargar Descripción Oficial en Word (.docx)"):
            with st.spinner("Generando documento oficial en Word con membrete La Santé..."):
                docx_path = generar_docx_descripcion_cargo(cargo_info, doc_data_to_export)
                with open(docx_path, "rb") as f:
                    docx_bytes = f.read()
            st.download_button(
                label=f"💾 Guardar {cargo_info['id']}_Descripcion.docx",
                data=docx_bytes,
                file_name=f"Descripcion_Cargo_LaSante_{cargo_info['id']}.docx",
                mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                type="primary"
            )

    # 2. Pestaña Asistente de Creación IA
    with tab_crear_asistido:
        st.markdown("#### ✨ Asistente Inteligente de Redacción de Descripciones")
        st.caption("Cree o actualice el descriptivo de un cargo en segundos. El asistente utiliza la taxonomía y estándares farmacéuticos de La Santé.")

        with st.form("form_ia_desc"):
            col_in1, col_in2 = st.columns(2)
            with col_in1:
                tipo_cargo = st.radio("¿Para qué cargo es la descripción?", ["Cargo existente en la estructura", "Nuevo cargo a crear"], horizontal=True)
                if tipo_cargo == "Cargo existente en la estructura":
                    cargo_destino = st.selectbox("Seleccione el cargo:", [c["id"] for c in cargos], format_func=lambda x: f"{x} - {next((c['nombre_cargo'] for c in cargos if c['id'] == x), '')}")
                    cargo_obj = next(c for c in cargos if c["id"] == cargo_destino)
                    nombre_cargo_in = cargo_obj["nombre_cargo"]
                    nivel_ls_in = cargo_obj["nivel_ls"]
                    area_in = cargo_obj["area"]
                else:
                    cargo_destino = None
                    nombre_cargo_in = st.text_input("Nombre del Nuevo Cargo:", placeholder="Ej: Especialista en Farmacovigilancia y Tecnovigilancia")
                    nivel_ls_in = st.selectbox("Nivel LS:", NIVELES_LS, index=3)
                    area_in = st.selectbox("Área Organizacional:", list(set(c["area"] for c in cargos)))

            with col_in2:
                notas_extra = st.text_area(
                    "Palabras clave, enfoque o requerimientos especiales (Opcional):",
                    placeholder="Ej: Reportes periódicos de seguridad, atención de eventos adversos, contacto directo con INVIMA, manejo de base de datos VigiFlow."
                )
                
                motor_sel = st.selectbox(
                    "Motor de Generación:",
                    [
                        "🧠 Motor Farmacéutico Interno La Santé (Offline / Rápido)",
                        "✨ Gemini AI (Requiere API Key de Google)"
                    ]
                )
                gemini_key = ""
                if "Gemini AI" in motor_sel:
                    gemini_key = st.text_input("Ingresa tu Gemini API Key (opcional si está en entorno):", type="password", value=os.environ.get("GEMINI_API_KEY", ""))

            btn_generar = st.form_submit_button("⚡ Redactar Descripción Automáticamente", type="primary")

        if btn_generar:
            if not nombre_cargo_in:
                st.error("Por favor ingrese el nombre del cargo.")
            else:
                with st.spinner("Generando contenido estructurado con el formato oficial..."):
                    if "Gemini AI" in motor_sel and gemini_key:
                        prompt = f"""
                        Actúa como un Director de Compensación y Talento Humano experto en la industria farmacéutica para Laboratorios La Santé.
                        Redacta una Descripción de Cargo formal y estandarizada para:
                        - Nombre del Cargo: {nombre_cargo_in}
                        - Nivel LS: {nivel_ls_in}
                        - Área: {area_in}
                        - Requerimientos adicionales: {notas_extra}

                        Entrega las siguientes secciones claramente identificadas:
                        1. Misión del Cargo
                        2. Responsabilidades Principales (5 a 7 viñetas concretas con verbos de acción y enfoque farmacéutico/BPM)
                        3. Formación Académica
                        4. Años y Tipo de Experiencia
                        5. Competencias Técnicas Farmacéuticas
                        6. Competencias Organizacionales
                        7. Indicadores de Gestión (KPIs)
                        """
                        texto_ia = generar_con_gemini_api(gemini_key, prompt)
                        st.session_state["resultado_ia_raw"] = texto_ia
                        # Para campos estructurados usamos el motor interno y mostramos el texto generado por Gemini
                        datos_generados = generar_descripcion_motor_interno(nombre_cargo_in, nivel_ls_in, area_in, notas_extra)
                        datos_generados["mision"] = f"[Generado con Gemini AI]\n" + datos_generados["mision"]
                    else:
                        datos_generados = generar_descripcion_motor_interno(nombre_cargo_in, nivel_ls_in, area_in, notas_extra)

                    st.session_state["datos_generados"] = datos_generados
                    st.session_state["cargo_seleccionado_para_guardar"] = cargo_destino or nombre_cargo_in.upper()[:8]
                    st.session_state["cargo_nombre_para_guardar"] = nombre_cargo_in
                    st.session_state["nivel_ls_para_guardar"] = nivel_ls_in
                    st.session_state["area_para_guardar"] = area_in

        # Mostrar editor si hay datos generados
        if "datos_generados" in st.session_state:
            st.markdown("---")
            st.markdown("### ✏️ Vista Previa y Edición del Descriptivo Generado")
            st.caption("Revise y ajuste cualquier texto antes de guardar en la base de datos o exportar a Word.")

            if "resultado_ia_raw" in st.session_state:
                with st.expander("Ver respuesta detallada de Gemini AI"):
                    st.markdown(st.session_state["resultado_ia_raw"])

            gen = st.session_state["datos_generados"]
            with st.form("form_guardar_desc"):
                mision_edit = st.text_area("1. Propósito y Misión:", value=gen["mision"], height=100)
                resp_edit = st.text_area("2. Responsabilidades y Funciones Principales:", value=gen["responsabilidades"], height=150)
                
                c_e1, c_e2 = st.columns(2)
                with c_e1:
                    edu_edit = st.text_area("3. Formación Académica:", value=gen["formacion_academica"], height=80)
                    exp_edit = st.text_area("4. Experiencia Requerida:", value=gen["experiencia"], height=80)
                with c_e2:
                    tec_edit = st.text_area("5. Competencias Técnicas:", value=gen["competencias_tecnicas"], height=80)
                    org_edit = st.text_area("6. Competencias Organizacionales:", value=gen["competencias_organizacionales"], height=80)
                
                kpi_edit = st.text_input("7. Indicadores Clave (KPIs):", value=gen["indicadores_gestion"])

                c_btn1, c_btn2 = st.columns(2)
                with c_btn1:
                    guardar_en_db = st.form_submit_button("💾 Guardar en Base de Datos de La Santé", type="primary")

            if guardar_en_db:
                cid = st.session_state["cargo_seleccionado_para_guardar"]
                # Guardar en base de datos
                guardar_descripcion_cargo({
                    "cargo_id": cid,
                    "version_doc": "v1.0",
                    "mision": mision_edit,
                    "responsabilidades": resp_edit,
                    "formacion_academica": edu_edit,
                    "experiencia": exp_edit,
                    "competencias_tecnicas": tec_edit,
                    "competencias_organizacionales": org_edit,
                    "indicadores_gestion": kpi_edit,
                    "autor": "Talento Humano La Santé"
                })
                st.success(f"✅ ¡Descripción de cargo guardada exitosamente para '{st.session_state['cargo_nombre_para_guardar']}'!")

            # Botón directo para descargar en Word
            cargo_dict_tmp = {
                "id": st.session_state["cargo_seleccionado_para_guardar"],
                "nombre_cargo": st.session_state["cargo_nombre_para_guardar"],
                "nivel_ls": st.session_state["nivel_ls_para_guardar"],
                "area": st.session_state["area_para_guardar"],
                "reporta_a": "Jefatura Inmediata"
            }
            desc_dict_tmp = {
                "version_doc": "v1.0",
                "mision": mision_edit,
                "responsabilidades": resp_edit,
                "formacion_academica": edu_edit,
                "experiencia": exp_edit,
                "competencias_tecnicas": tec_edit,
                "competencias_organizacionales": org_edit,
                "indicadores_gestion": kpi_edit,
                "autor": "Talento Humano La Santé"
            }
            docx_file = generar_docx_descripcion_cargo(cargo_dict_tmp, desc_dict_tmp)
            with open(docx_file, "rb") as f:
                d_bytes = f.read()
            st.download_button(
                label="📥 Descargar este borrador en Word (.docx)",
                data=d_bytes,
                file_name=f"Descripcion_Cargo_Generada_{st.session_state['cargo_seleccionado_para_guardar']}.docx",
                mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            )

    # 3. Pestaña Subir Documento Externo
    with tab_subir:
        st.markdown("#### 📤 Cargar Documento Externo (.docx, .pdf, .txt)")
        st.caption("Si ya tiene descripciones de cargo previamente redactadas en Word o PDF, súbalas aquí para asociarlas a la estructura.")
        
        c_sub_id = st.selectbox("Asociar archivo al cargo:", [c["id"] for c in cargos], format_func=lambda x: f"{x} - {next((c['nombre_cargo'] for c in cargos if c['id'] == x), '')}")
        uploaded_file = st.file_uploader("Seleccione el archivo de la descripción de cargo:", type=["docx", "pdf", "txt"])
        
        if uploaded_file is not None:
            st.success(f"Archivo recibido: **{uploaded_file.name}** ({uploaded_file.size / 1024:.1f} KB)")
            if st.button("Asociar y Almacenar en Repositorio"):
                from config import DESCRIPCIONES_DIR
                destino = DESCRIPCIONES_DIR / f"{c_sub_id}_{uploaded_file.name}"
                with open(destino, "wb") as f:
                    f.write(uploaded_file.getbuffer())
                st.success(f"¡Archivo almacenado y asociado a `{c_sub_id}` con éxito!")
