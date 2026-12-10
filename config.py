"""
Configuración global y constantes para la plataforma de Organigramas de La Santé.
"""
from pathlib import Path

# Rutas del proyecto
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
DESCRIPCIONES_DIR = DATA_DIR / "descripciones"
EXPORTS_DIR = DATA_DIR / "exports"
DB_PATH = DATA_DIR / "lasante_org.db"

# Asegurar directorios
for d in [DATA_DIR, UPLOADS_DIR, DESCRIPCIONES_DIR, EXPORTS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

# Identidad Corporativa La Santé
COLOR_PRIMARY = "#004B87"      # Azul Institucional La Santé
COLOR_SECONDARY = "#00A3E0"    # Cyan Farmacéutico
COLOR_ACCENT = "#00A896"       # Verde Salud / Bienestar
COLOR_BG_LIGHT = "#F4F7FB"
COLOR_DARK = "#1E293B"

# Niveles LS Oficiales (Exactos según requerimiento de La Santé)
NIVELES_LS = [
    "Comite Ejecutivo",
    "Grupo Gerencial",
    "Coordinador/Supervisor",
    "Especialista",
    "Ventas",
    "Administrativo",
    "Operativo"
]

# Paleta cromática por Nivel LS para diagramas y etiquetas
NIVEL_LS_COLORS = {
    "Comite Ejecutivo": {
        "bg": "#4A154B",
        "border": "#2E0830",
        "text": "#FFFFFF",
        "badge": "rgba(74, 21, 75, 0.12)",
        "badge_text": "#4A154B"
    },
    "Grupo Gerencial": {
        "bg": "#004B87",
        "border": "#002F54",
        "text": "#FFFFFF",
        "badge": "rgba(0, 75, 135, 0.12)",
        "badge_text": "#004B87"
    },
    "Coordinador/Supervisor": {
        "bg": "#00838F",
        "border": "#005662",
        "text": "#FFFFFF",
        "badge": "rgba(0, 131, 143, 0.12)",
        "badge_text": "#00838F"
    },
    "Especialista": {
        "bg": "#6366F1",
        "border": "#4338CA",
        "text": "#FFFFFF",
        "badge": "rgba(99, 102, 241, 0.12)",
        "badge_text": "#4338CA"
    },
    "Ventas": {
        "bg": "#D97706",
        "border": "#B45309",
        "text": "#FFFFFF",
        "badge": "rgba(217, 119, 6, 0.12)",
        "badge_text": "#B45309"
    },
    "Administrativo": {
        "bg": "#2563EB",
        "border": "#1D4ED8",
        "text": "#FFFFFF",
        "badge": "rgba(37, 99, 235, 0.12)",
        "badge_text": "#1D4ED8"
    },
    "Operativo": {
        "bg": "#475569",
        "border": "#334155",
        "text": "#FFFFFF",
        "badge": "rgba(71, 85, 105, 0.12)",
        "badge_text": "#334155"
    }
}

# Estados del flujo de aprobación
ESTADOS_APROBACION = [
    "Borrador",
    "En Revisión",
    "Aprobado Oficial",
    "Histórico"
]
