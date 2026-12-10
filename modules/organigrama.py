"""
Módulo de Visualización Interactiva del Organigrama para La Santé.
"""
import streamlit as st
import streamlit.components.v1 as components
from database import get_todos_los_cargos, get_areas, get_arbol_jerarquico, get_cargo_por_id
from components.visual_tree import render_organigrama_interactivo
from config import NIVELES_LS, NIVEL_LS_COLORS

def render_modulo_organigrama():
    st.markdown("""
        <div style="margin-bottom: 20px;">
            <h2 style="color: #004B87; margin-bottom: 4px;">🌳 Organigrama Interactivo</h2>
            <p style="color: #64748B; font-size: 14px;">
                Visualice, explore y filtre la estructura jerárquica de <b>Laboratorios La Santé</b> en tiempo real. 
                Haga clic sobre cualquier cargo para desplegar el panel de colaboradores, fechas de ingreso y descriptivo.
            </p>
        </div>
    """, unsafe_allow_html=True)

    # 1. Filtros y Búsqueda
    col_filtro1, col_filtro2, col_busqueda = st.columns([1.2, 1.2, 1.6])
    
    areas_disponibles = ["Todas"] + get_areas()
    with col_filtro1:
        area_sel = st.selectbox("🏢 Filtrar por Área / Gerencia:", areas_disponibles, index=0)
    
    niveles_disponibles = ["Todos"] + NIVELES_LS
    with col_filtro2:
        nivel_sel = st.selectbox("🏷️ Filtrar por Nivel LS:", niveles_disponibles, index=0)
        
    with col_busqueda:
        busqueda_txt = st.text_input("🔍 Buscar colaborador, cargo o cédula:", placeholder="Ej: Restrepo, Calidad, 80123...")

    # 2. Resumen Métricas Rápidas
    cargos_filtrados = get_todos_los_cargos(filtro_area=area_sel, filtro_nivel=nivel_sel)
    total_cargos = len(cargos_filtrados)
    total_ocupantes = sum(c.get("total_ocupantes", 0) for c in cargos_filtrados)
    vacantes = sum(1 for c in cargos_filtrados if c.get("total_ocupantes", 0) == 0)

    col_m1, col_m2, col_m3, col_m4 = st.columns(4)
    with col_m1:
        st.metric("Total Cargos", f"{total_cargos}")
    with col_m2:
        st.metric("Colaboradores Activos", f"{total_ocupantes}")
    with col_m3:
        st.metric("Cargos Vacantes", f"{vacantes}", delta_color="inverse")
    with col_m4:
        area_txt = "General" if area_sel == "Todas" else area_sel
        st.metric("Alcance Visual", area_txt[:18] + ("..." if len(area_txt) > 18 else ""))

    # 3. Canvas Interactivo
    # Determinar si filtramos por raíz cuando se selecciona un área específica
    raiz_filtro = None
    if area_sel != "Todas":
        # Buscar el cargo de mayor jerarquía en esa área
        for c in cargos_filtrados:
            if c.get("nivel_ls") in ["Comite Ejecutivo", "Grupo Gerencial"]:
                raiz_filtro = c["id"]
                break

    arbol_datos = get_arbol_jerarquico(raiz_id=raiz_filtro)
    
    html_organigrama = render_organigrama_interactivo(
        arbol_data=arbol_datos,
        filtro_busqueda=busqueda_txt,
        height=660
    )

    st.markdown("""
        <div style="background:#FFFFFF; border-radius:12px; border:1px solid #E2E8F0; overflow:hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); margin-top: 15px;">
    """, unsafe_allow_html=True)
    
    components.html(html_organigrama, height=660, scrolling=False)
    
    st.markdown("</div>", unsafe_allow_html=True)

    # 4. Leyenda de Niveles LS
    st.markdown("<div style='margin-top: 15px; font-size: 12px; font-weight: 600; color: #475569;'>Convenciones de Niveles LS:</div>", unsafe_allow_html=True)
    cols_leyenda = st.columns(len(NIVELES_LS))
    for idx, nivel in enumerate(NIVELES_LS):
        color_info = NIVEL_LS_COLORS.get(nivel, {"bg": "#004B87", "badge": "#E2E8F0", "badge_text": "#0F172A"})
        with cols_leyenda[idx]:
            st.markdown(f"""
                <div style="background:{color_info['badge']}; color:{color_info['badge_text']}; padding: 4px 6px; border-radius: 4px; font-size: 11px; text-align: center; font-weight: bold; border: 1px solid {color_info['bg']}30;">
                    {nivel}
                </div>
            """, unsafe_allow_html=True)

    # 5. Vista en Tablero Detallada (Desplegable)
    with st.expander("📋 Ver lista estructurada de cargos y ocupantes"):
        if not cargos_filtrados:
            st.info("No hay cargos que coincidan con los filtros seleccionados.")
        else:
            for c in cargos_filtrados:
                detalle = get_cargo_por_id(c["id"])
                c_col1, c_col2, c_col3 = st.columns([2, 1.2, 1.2])
                with c_col1:
                    st.markdown(f"**{detalle['nombre_cargo']}** (`{detalle['id']}`) — *{detalle['area']}*")
                    if detalle.get("nombre_cargo_superior"):
                        st.caption(f"↳ Reporta a: {detalle['nombre_cargo_superior']}")
                with c_col2:
                    color_n = NIVEL_LS_COLORS.get(detalle["nivel_ls"], {}).get("badge_text", "#004B87")
                    st.markdown(f"<span style='color:{color_n}; font-weight:600;'>{detalle['nivel_ls']}</span>", unsafe_allow_html=True)
                with c_col3:
                    n_ocup = detalle.get("total_ocupantes", 0)
                    if n_ocup == 0:
                        st.error("Vacante (0 ocupantes)")
                    else:
                        st.success(f"{n_ocup} {'ocupante' if n_ocup == 1 else 'ocupantes'}")
                
                # Lista de ocupantes
                if detalle.get("ocupantes"):
                    cols_oc = st.columns(len(detalle["ocupantes"]))
                    for i_oc, oc in enumerate(detalle["ocupantes"]):
                        with cols_oc[i_oc % len(cols_oc)]:
                            st.caption(f"👤 **{oc['nombre_completo']}**\n\nDoc: {oc['documento']} | ⏳ Antigüedad: {oc['antiguedad']['texto']}\n\nIngreso: {oc['fecha_ingreso']}")
                st.divider()
