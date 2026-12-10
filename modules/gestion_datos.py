"""
Módulo de Gestión de Datos, Carga Masiva (Excel) y Edición Directa en La Santé.
"""
import io
import pandas as pd
import streamlit as st
from datetime import datetime, date
from database import (
    get_todos_los_cargos,
    get_colaboradores,
    guardar_cargo,
    eliminar_cargo,
    guardar_colaborador,
    eliminar_colaborador,
    get_areas
)
from config import NIVELES_LS, NIVEL_LS_COLORS

def generar_plantilla_excel() -> bytes:
    """Genera un archivo Excel en memoria con formato oficial y datos muestra."""
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        # Hoja 1: Cargos
        df_cargos = pd.DataFrame([
            {
                "codigo_cargo": "DIR-GEN",
                "nombre_cargo": "Dirección General",
                "area": "Presidencia & Dirección General",
                "departamento": "Dirección General",
                "reporta_a_codigo": "",
                "nivel_ls": "Comite Ejecutivo",
                "mision": "Definir la estrategia corporativa y liderar la organización."
            },
            {
                "codigo_cargo": "GER-GAR-CAL",
                "nombre_cargo": "Gerencia de Garantía de Calidad",
                "area": "Técnica y Aseguramiento de Calidad",
                "departamento": "Calidad",
                "reporta_a_codigo": "DIR-GEN",
                "nivel_ls": "Grupo Gerencial",
                "mision": "Asegurar el cumplimiento de normatividad BPM y calidad farmacéutica."
            },
            {
                "codigo_cargo": "COORD-VAL",
                "nombre_cargo": "Coordinación de Validaciones",
                "area": "Técnica y Aseguramiento de Calidad",
                "departamento": "Calidad",
                "reporta_a_codigo": "GER-GAR-CAL",
                "nivel_ls": "Coordinador/Supervisor",
                "mision": "Coordinar protocolos de calificación y validación."
            },
            {
                "codigo_cargo": "ESP-VAL",
                "nombre_cargo": "Especialista en Validación",
                "area": "Técnica y Aseguramiento de Calidad",
                "departamento": "Calidad",
                "reporta_a_codigo": "COORD-VAL",
                "nivel_ls": "Especialista",
                "mision": "Ejecutar pruebas analíticas y calificación técnica."
            }
        ])
        df_cargos.to_excel(writer, sheet_name="Cargos", index=False)

        # Hoja 2: Colaboradores
        df_colab = pd.DataFrame([
            {
                "documento": "80123456",
                "nombre_completo": "Carlos Restrepo Gómez",
                "codigo_cargo": "DIR-GEN",
                "correo": "carlos.restrepo@lasante.com.co",
                "sede": "Sede Corporativa",
                "fecha_ingreso": "2015-03-01"
            },
            {
                "documento": "52987123",
                "nombre_completo": "Ana Lucía Cárdenas",
                "codigo_cargo": "GER-GAR-CAL",
                "correo": "ana.cardenas@lasante.com.co",
                "sede": "Planta Bogotá",
                "fecha_ingreso": "2020-04-12"
            },
            {
                "documento": "1018456789",
                "nombre_completo": "Julián Esteban Rivera",
                "codigo_cargo": "COORD-VAL",
                "correo": "julian.rivera@lasante.com.co",
                "sede": "Planta Bogotá",
                "fecha_ingreso": "2021-09-01"
            }
        ])
        df_colab.to_excel(writer, sheet_name="Colaboradores", index=False)

    return output.getvalue()

def render_modulo_gestion_datos():
    st.markdown("""
        <div style="margin-bottom: 20px;">
            <h2 style="color: #004B87; margin-bottom: 4px;">👥 Gestión de Estructura y Colaboradores</h2>
            <p style="color: #64748B; font-size: 14px;">
                Cargue archivos masivos en <b>Excel (.xlsx)</b>, descargue la plantilla corporativa o 
                cree y modifique cargos y colaboradores en tiempo real sin salir de la plataforma.
            </p>
        </div>
    """, unsafe_allow_html=True)

    tab_excel, tab_cargos, tab_colaboradores = st.tabs([
        "📊 Carga y Descarga de Excel",
        "🏛️ Administrar Cargos",
        "👤 Administrar Colaboradores"
    ])

    # 1. Pestaña Excel
    with tab_excel:
        col_ex1, col_ex2 = st.columns(2)
        
        with col_ex1:
            st.markdown("#### 📥 1. Descargar Plantilla Oficial")
            st.write("Descargue el formato estándar en Excel con las hojas preconfiguradas de **Cargos** y **Colaboradores**.")
            plantilla_bytes = generar_plantilla_excel()
            st.download_button(
                label="⬇️ Descargar Plantilla Excel (.xlsx)",
                data=plantilla_bytes,
                file_name="Plantilla_Organigrama_LaSante.xlsx",
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                type="primary"
            )
            st.caption("Nota: Los valores en 'nivel_ls' deben coincidir exactamente con los 7 niveles institucionales de La Santé.")

        with col_ex2:
            st.markdown("#### 📤 2. Subir Archivo Excel Actualizado")
            archivo_subido = st.file_uploader("Arrastre o seleccione el archivo Excel (.xlsx):", type=["xlsx", "xls"])
            modo_carga = st.radio("Modo de actualización:", ["Actualizar / Agregar (sin borrar previos)", "Reemplazar toda la estructura"], horizontal=True)

            if archivo_subido is not None:
                if st.button("🚀 Procesar e Importar Datos", type="primary"):
                    try:
                        with st.spinner("Leyendo y validando estructura de Excel..."):
                            excel_file = pd.ExcelFile(archivo_subido)
                            
                            if "Cargos" in excel_file.sheet_names:
                                df_c = pd.read_excel(excel_file, "Cargos")
                                for _, row in df_c.iterrows():
                                    if pd.notna(row.get("codigo_cargo")):
                                        guardar_cargo({
                                            "id": str(row["codigo_cargo"]).strip(),
                                            "nombre_cargo": str(row["nombre_cargo"]).strip(),
                                            "area": str(row.get("area", "General")).strip(),
                                            "departamento": str(row.get("departamento", "")),
                                            "reporta_a": str(row["reporta_a_codigo"]).strip() if pd.notna(row.get("reporta_a_codigo")) and str(row["reporta_a_codigo"]).strip() else None,
                                            "nivel_ls": str(row.get("nivel_ls", "Operativo")).strip(),
                                            "mision": str(row.get("mision", ""))
                                        }, es_nuevo=True)
                            
                            if "Colaboradores" in excel_file.sheet_names:
                                df_col = pd.read_excel(excel_file, "Colaboradores")
                                for _, row in df_col.iterrows():
                                    if pd.notna(row.get("documento")) and pd.notna(row.get("codigo_cargo")):
                                        f_ingreso = str(row.get("fecha_ingreso", "2024-01-01"))
                                        if isinstance(row.get("fecha_ingreso"), (datetime, pd.Timestamp)):
                                            f_ingreso = row["fecha_ingreso"].strftime("%Y-%m-%d")
                                        guardar_colaborador({
                                            "documento": str(row["documento"]).strip(),
                                            "nombre_completo": str(row["nombre_completo"]).strip(),
                                            "cargo_id": str(row["codigo_cargo"]).strip(),
                                            "correo": str(row.get("correo", "")),
                                            "sede": str(row.get("sede", "Planta Bogotá")),
                                            "fecha_ingreso": f_ingreso
                                        }, es_nuevo=True)

                        st.success("¡Datos importados y estructura actualizada exitosamente!")
                        st.rerun()
                    except Exception as e:
                        st.error(f"Error al procesar el archivo Excel: {str(e)}")

    # 2. Pestaña Administrar Cargos
    with tab_cargos:
        cargos = get_todos_los_cargos()
        col_c_izq, col_c_der = st.columns([1.2, 1.8])

        with col_c_izq:
            st.markdown("#### ➕ Crear / Editar Cargo")
            modo_cargo = st.radio("Acción:", ["Crear Nuevo Cargo", "Modificar Existente"], horizontal=True)
            
            cargo_a_editar = None
            if modo_cargo == "Modificar Existente" and cargos:
                c_sel_id = st.selectbox("Seleccione el cargo a modificar:", [c["id"] for c in cargos], format_func=lambda x: f"{x} - {next((c['nombre_cargo'] for c in cargos if c['id'] == x), '')}")
                cargo_a_editar = next(c for c in cargos if c["id"] == c_sel_id)

            with st.form("form_cargo"):
                nuevo_id = st.text_input("Código / ID del Cargo:", value=cargo_a_editar["id"] if cargo_a_editar else "", disabled=(modo_cargo == "Modificar Existente"))
                nombre_c = st.text_input("Nombre del Cargo:", value=cargo_a_editar["nombre_cargo"] if cargo_a_editar else "")
                
                areas_list = get_areas() or ["Técnica y Aseguramiento de Calidad", "Operaciones y Manufactura", "Comercial y Mercadeo", "Talento Humano"]
                area_c = st.selectbox("Área:", areas_list, index=areas_list.index(cargo_a_editar["area"]) if cargo_a_editar and cargo_a_editar["area"] in areas_list else 0)
                
                # Reporta A
                opciones_padre = ["(Ninguno - Máxima Jerarquía)"] + [c["id"] for c in cargos if not cargo_a_editar or c["id"] != cargo_a_editar["id"]]
                padre_idx = 0
                if cargo_a_editar and cargo_a_editar.get("reporta_a") in opciones_padre:
                    padre_idx = opciones_padre.index(cargo_a_editar["reporta_a"])
                reporta_c = st.selectbox("Reporta a:", opciones_padre, index=padre_idx)
                
                nivel_idx = NIVELES_LS.index(cargo_a_editar["nivel_ls"]) if cargo_a_editar and cargo_a_editar["nivel_ls"] in NIVELES_LS else 3
                nivel_c = st.selectbox("Nivel LS:", NIVELES_LS, index=nivel_idx)
                
                mision_c = st.text_area("Misión del Cargo:", value=cargo_a_editar.get("mision", "") if cargo_a_editar else "")

                btn_guardar_c = st.form_submit_button("💾 Guardar Cargo", type="primary")

            if btn_guardar_c:
                if not nuevo_id or not nombre_c:
                    st.error("El código y el nombre del cargo son obligatorios.")
                else:
                    rep_id = None if reporta_c == "(Ninguno - Máxima Jerarquía)" else reporta_c
                    guardar_cargo({
                        "id": nuevo_id.strip(),
                        "nombre_cargo": nombre_c.strip(),
                        "area": area_c.strip(),
                        "departamento": area_c.strip(),
                        "reporta_a": rep_id,
                        "nivel_ls": nivel_c,
                        "mision": mision_c.strip()
                    }, es_nuevo=(modo_cargo == "Crear Nuevo Cargo"))
                    st.success("¡Cargo guardado exitosamente!")
                    st.rerun()

        with col_c_der:
            st.markdown("#### 📋 Catálogo Actual de Cargos")
            df_cargos_view = pd.DataFrame([
                {
                    "Código": c["id"],
                    "Cargo": c["nombre_cargo"],
                    "Área": c["area"],
                    "Nivel LS": c["nivel_ls"],
                    "Reporta A": c.get("nombre_cargo_superior") or c.get("reporta_a") or "—",
                    "Ocupantes": c.get("total_ocupantes", 0)
                } for c in cargos
            ])
            st.dataframe(df_cargos_view, use_container_width=True, height=450)
            
            # Opción de eliminación segura
            if cargos:
                with st.expander("🗑️ Zona de Peligro: Eliminar Cargo"):
                    c_del = st.selectbox("Cargo a eliminar:", [c["id"] for c in cargos], key="del_c_sel")
                    if st.button("Confirmar Eliminación del Cargo", type="secondary"):
                        eliminar_cargo(c_del)
                        st.warning(f"Cargo {c_del} eliminado.")
                        st.rerun()

    # 3. Pestaña Administrar Colaboradores
    with tab_colaboradores:
        colabs = get_colaboradores()
        cargos = get_todos_los_cargos()

        col_col_izq, col_col_der = st.columns([1.2, 1.8])

        with col_col_izq:
            st.markdown("#### 👤 Registrar / Editar Colaborador")
            modo_colab = st.radio("Acción Colaborador:", ["Nuevo Ingreso / Colaborador", "Modificar Existente"], horizontal=True)

            colab_a_editar = None
            if modo_colab == "Modificar Existente" and colabs:
                doc_sel = st.selectbox("Seleccione colaborador por documento:", [c["documento"] for c in colabs], format_func=lambda x: f"{x} - {next((c['nombre_completo'] for c in colabs if str(c['documento']) == str(x)), '')}")
                colab_a_editar = next(c for c in colabs if str(c["documento"]) == str(doc_sel))

            with st.form("form_colab"):
                doc_in = st.text_input("Número de Documento / Cédula:", value=str(colab_a_editar["documento"]) if colab_a_editar else "", disabled=(modo_colab == "Modificar Existente"))
                nom_in = st.text_input("Nombre Completo:", value=colab_a_editar["nombre_completo"] if colab_a_editar else "")
                
                cargos_choices = [c["id"] for c in cargos]
                cargo_default_idx = 0
                if colab_a_editar and colab_a_editar["cargo_id"] in cargos_choices:
                    cargo_default_idx = cargos_choices.index(colab_a_editar["cargo_id"])
                
                cargo_sel_in = st.selectbox("Cargo Asignado:", cargos_choices, index=cargo_default_idx, format_func=lambda x: f"{x} - {next((c['nombre_cargo'] for c in cargos if c['id'] == x), '')}")
                
                correo_in = st.text_input("Correo Electrónico Corporativo:", value=colab_a_editar.get("correo", "") if colab_a_editar else "")
                sede_in = st.selectbox("Sede:", ["Planta Bogotá", "Sede Corporativa", "Regional Bogotá Norte", "Regional Bogotá Sur", "Regional Cundinamarca", "Regional Occidente"], index=0)
                
                # Fecha de ingreso
                f_ing_val = date.today()
                if colab_a_editar and colab_a_editar.get("fecha_ingreso"):
                    try:
                        f_ing_val = datetime.strptime(colab_a_editar["fecha_ingreso"], "%Y-%m-%d").date()
                    except Exception:
                        pass
                fecha_in = st.date_input("Fecha de Ingreso a La Santé:", value=f_ing_val)

                btn_guardar_col = st.form_submit_button("💾 Guardar Colaborador", type="primary")

            if btn_guardar_col:
                if not doc_in or not nom_in:
                    st.error("Cédula y Nombre son obligatorios.")
                else:
                    guardar_colaborador({
                        "documento": doc_in.strip(),
                        "nombre_completo": nom_in.strip(),
                        "cargo_id": cargo_sel_in,
                        "correo": correo_in.strip(),
                        "sede": sede_in,
                        "fecha_ingreso": fecha_in.strftime("%Y-%m-%d"),
                        "estado": "Activo"
                    }, es_nuevo=(modo_colab == "Nuevo Ingreso / Colaborador"))
                    st.success("¡Colaborador guardado exitosamente!")
                    st.rerun()

        with col_col_der:
            st.markdown("#### 👥 Listado de Ocupantes Activos")
            busq = st.text_input("Buscar colaborador en lista:", placeholder="Cédula o nombre...")
            colabs_filtrados = [c for c in colabs if not busq or busq.lower() in c['nombre_completo'].lower() or busq in str(c['documento'])]
            
            df_colabs_view = pd.DataFrame([
                {
                    "Doc": c["documento"],
                    "Nombre": c["nombre_completo"],
                    "Cargo": c["nombre_cargo"],
                    "Nivel LS": c["nivel_ls"],
                    "Antigüedad": c["antiguedad"]["texto"],
                    "Ingreso": c["fecha_ingreso"]
                } for c in colabs_filtrados
            ])
            st.dataframe(df_colabs_view, use_container_width=True, height=450)

            # Opción de dar de baja
            if colabs:
                with st.expander("🗑️ Dar de Baja Colaborador"):
                    doc_del = st.selectbox("Colaborador a retirar:", [c["documento"] for c in colabs], format_func=lambda x: f"{x} - {next((c['nombre_completo'] for c in colabs if str(c['documento']) == str(x)), '')}", key="del_col_sel")
                    if st.button("Confirmar Retiro", type="secondary"):
                        eliminar_colaborador(doc_del)
                        st.warning(f"Colaborador {doc_del} retirado de la estructura.")
                        st.rerun()
