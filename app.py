"""
Aplicación Principal — Plataforma Integral de Organigramas y Descripciones de Cargo
Laboratorios La Santé S.A. | Dirección de Talento Humano y Compensación
"""
import streamlit as st
import pandas as pd
from demo_data import cargar_datos_demo
from database import get_todos_los_cargos, get_colaboradores, get_historial_aprobaciones
from modules.organigrama import render_modulo_organigrama
from modules.gestion_datos import render_modulo_gestion_datos
from modules.aprobaciones import render_modulo_aprobaciones
from modules.descripciones_cargo import render_modulo_descripciones
from config import COLOR_PRIMARY, COLOR_SECONDARY, NIVELES_LS, NIVEL_LS_COLORS

# 1. Configuración de la Página
st.set_page_config(
    page_title="La Santé — Organigramas & Descripciones de Cargo",
    page_icon="🏛️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# 2. Inicialización de Datos
cargar_datos_demo(forzar_recarga=False)

# 3. Estilos CSS Personalizados con Identidad La Santé
st.markdown("""
<style>
    /* Tipografía y encabezados */
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    html, body, [class*="css"] {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }
    
    /* Barra lateral */
    [data-testid="stSidebar"] {
        background-color: #0A2540;
        color: #F8FAFC;
    }
    [data-testid="stSidebar"] * {
        color: #F8FAFC;
    }
    [data-testid="stSidebar"] .stRadio label {
        color: #E2E8F0 !important;
        font-weight: 500;
        font-size: 14px;
        padding: 6px 12px;
        border-radius: 6px;
        transition: all 0.2s ease;
    }
    [data-testid="stSidebar"] .stRadio label:hover {
        background-color: rgba(255, 255, 255, 0.08);
    }

    /* Botones primarios */
    button[kind="primary"] {
        background-color: #004B87 !important;
        border-color: #004B87 !important;
        font-weight: 600 !important;
        border-radius: 8px !important;
        padding: 0.5rem 1.2rem !important;
        transition: all 0.2s ease !important;
    }
    button[kind="primary"]:hover {
        background-color: #003662 !important;
        border-color: #003662 !important;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 75, 135, 0.25);
    }

    /* Métricas */
    [data-testid="stMetricValue"] {
        font-weight: 800;
        color: #004B87;
    }
    [data-testid="stMetricLabel"] {
        font-weight: 600;
        color: #64748B;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    /* Pestañas */
    .stTabs [data-baseweb="tab-list"] {
        gap: 8px;
    }
    .stTabs [data-baseweb="tab"] {
        border-radius: 6px 6px 0 0;
        padding: 8px 16px;
        font-weight: 600;
        color: #475569;
    }
    .stTabs [aria-selected="true"] {
        color: #004B87 !important;
        border-bottom-color: #004B87 !important;
    }

    /* Header Banner Superior */
    .header-banner {
        background: linear-gradient(135deg, #004B87 0%, #00294D 100%);
        color: white;
        padding: 22px 28px;
        border-radius: 12px;
        margin-bottom: 24px;
        box-shadow: 0 4px 15px rgba(0, 75, 135, 0.15);
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .header-title {
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.5px;
        margin: 0;
    }
    .header-subtitle {
        font-size: 13px;
        color: #93C5FD;
        margin-top: 4px;
        font-weight: 400;
    }
    .badge-oficial {
        background: rgba(255, 255, 255, 0.15);
        border: 1px solid rgba(255, 255, 255, 0.25);
        padding: 6px 14px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        backdrop-filter: blur(4px);
    }
</style>
""", unsafe_allow_html=True)

# 4. Banner Superior Institucional
historial = get_historial_aprobaciones()
version_activa = historial[0]["version"] if historial else "v1.0"

st.markdown(f"""
<div class="header-banner">
    <div>
        <div class="header-title">🏛️ LABORATORIOS LA SANTÉ</div>
        <div class="header-subtitle">Dirección de Talento Humano & Compensación — Sistema de Estructura Organizacional</div>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
        <span class="badge-oficial">📋 Versión Oficial Vigente: <b>{version_activa}</b></span>
        <span class="badge-oficial" style="background:#22C55E25; border-color:#22C55E; color:#86EFAC;">● En Línea</span>
    </div>
</div>
""", unsafe_allow_html=True)

# 5. Menú Lateral de Navegación
with st.sidebar:
    st.markdown("""
        <div style="text-align: center; padding: 10px 0 20px 0;">
            <div style="font-size: 28px; font-weight: 900; letter-spacing: 1px; color: #FFFFFF;">
                LA SANTÉ
            </div>
            <div style="font-size: 11px; color: #94A3B8; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 2px;">
                Farmacéutica de Calidad
            </div>
        </div>
    """, unsafe_allow_html=True)

    st.markdown("<div style='font-size: 11px; font-weight: 700; color: #94A3B8; text-transform: uppercase; margin-bottom: 8px;'>MÓDULOS DEL SISTEMA</div>", unsafe_allow_html=True)

    modulo_seleccionado = st.radio(
        "Navegación:",
        [
            "🌳 Organigrama Interactivo",
            "👥 Gestión y Carga de Datos (Excel)",
            "✅ Aprobaciones Digitales (Cero Papel)",
            "📄 Descripciones de Cargo & Asistente IA",
            "📊 Analítica de Estructura y Headcount"
        ],
        label_visibility="collapsed"
    )

    st.markdown("---")
    
    # Métricas Globales en Barra Lateral
    cargos_all = get_todos_los_cargos()
    colabs_all = get_colaboradores()
    
    st.markdown("<div style='font-size: 11px; font-weight: 700; color: #94A3B8; text-transform: uppercase; margin-bottom: 8px;'>RESUMEN ORGANIZACIONAL</div>", unsafe_allow_html=True)
    st.markdown(f"**Posiciones / Cargos:** `{len(cargos_all)}`")
    st.markdown(f"**Colaboradores Activos:** `{len(colabs_all)}`")
    
    vacantes_count = sum(1 for c in cargos_all if c.get("total_ocupantes", 0) == 0)
    st.markdown(f"**Cargos Vacantes:** `{vacantes_count}`")

    st.markdown("---")
    st.caption("🔒 Documento de Uso Confidencial Interno. Sistema de Gestión de Calidad La Santé (BPM/GMP/ISO).")

# 6. Renderizado de Módulos según selección
if modulo_seleccionado == "🌳 Organigrama Interactivo":
    render_modulo_organigrama()

elif modulo_seleccionado == "👥 Gestión y Carga de Datos (Excel)":
    render_modulo_gestion_datos()

elif modulo_seleccionado == "✅ Aprobaciones Digitales (Cero Papel)":
    render_modulo_aprobaciones()

elif modulo_seleccionado == "📄 Descripciones de Cargo & Asistente IA":
    render_modulo_descripciones()

elif modulo_seleccionado == "📊 Analítica de Estructura y Headcount":
    st.markdown("""
        <div style="margin-bottom: 20px;">
            <h2 style="color: #004B87; margin-bottom: 4px;">📊 Analítica de Estructura Organizacional & Compensación</h2>
            <p style="color: #64748B; font-size: 14px;">
                Indicadores estratégicos de distribución de headcount, niveles LS y antigüedad en <b>Laboratorios La Santé</b>.
            </p>
        </div>
    """, unsafe_allow_html=True)

    colabs = get_colaboradores()
    cargos = get_todos_los_cargos()

    if not colabs:
        st.info("No hay colaboradores registrados para generar análisis.")
    else:
        df_colabs = pd.DataFrame(colabs)

        col_a1, col_a2, col_a3, col_a4 = st.columns(4)
        with col_a1:
            st.metric("Total Headcount Activo", f"{len(df_colabs)}")
        with col_a2:
            st.metric("Total Posiciones Definidas", f"{len(cargos)}")
        with col_a3:
            tasa_ocupacion = ((len(cargos) - vacantes_count) / len(cargos) * 100) if cargos else 0
            st.metric("Tasa de Ocupación", f"{tasa_ocupacion:.1f}%")
        with col_a4:
            promedio_antiguedad = sum(c["antiguedad"]["anios"] for c in colabs) / len(colabs) if colabs else 0
            st.metric("Antigüedad Promedio", f"{promedio_antiguedad:.1f} años")

        st.divider()

        col_g1, col_g2 = st.columns(2)

        with col_g1:
            st.markdown("#### 🏷️ Distribución de Colaboradores por Nivel LS")
            conteo_niveles = df_colabs["nivel_ls"].value_counts().reset_index()
            conteo_niveles.columns = ["Nivel LS", "Colaboradores"]
            st.bar_chart(conteo_niveles.set_index("Nivel LS"), color="#004B87")

        with col_g2:
            st.markdown("#### 🏢 Headcount por Área Organizacional")
            conteo_areas = df_colabs["area"].value_counts().reset_index()
            conteo_areas.columns = ["Área", "Colaboradores"]
            st.bar_chart(conteo_areas.set_index("Área"), color="#00A3E0")

        st.markdown("---")
        st.markdown("#### ⏳ Tabla de Antigüedad y Ocupación por Área")
        
        tabla_resumen = []
        for area in df_colabs["area"].unique():
            sub = df_colabs[df_colabs["area"] == area]
            pax = len(sub)
            anios_prom = sum(c["antiguedad"]["anios"] for _, c in sub.iterrows()) / pax if pax else 0
            tabla_resumen.append({
                "Área Organizacional": area,
                "Colaboradores": pax,
                "Antigüedad Promedio (Años)": f"{anios_prom:.1f} años",
                "Ocupantes más antiguos": ", ".join(sub.sort_values("fecha_ingreso")["nombre_completo"].head(2).tolist())
            })
        
        st.dataframe(pd.DataFrame(tabla_resumen), use_container_width=True)
