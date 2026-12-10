# 🏛️ Plataforma de Organigramas y Descripciones de Cargo — Laboratorios La Santé S.A.

Aplicación interactiva y ágil desarrollada para la **Dirección de Talento Humano y Compensación** de **Laboratorios La Santé**.

Diseñada para **eliminar por completo el ciclo manual de "PowerPoint/Visio ➔ Imprimir ➔ Firmar en físico ➔ Escanear"**, permitiendo gestionar estructuras dinámicas, controlar el headcount y redactar descripciones de cargo asistidas por Inteligencia Artificial.

---

## 🚀 Inicio Rápido

Para iniciar la aplicación en cualquier momento:
1. Haz doble clic en el archivo **`iniciar_app.bat`** en esta carpeta.
2. O desde la terminal en esta carpeta ejecuta:
   ```cmd
   .venv\Scripts\streamlit.exe run app.py
   ```
3. Se abrirá automáticamente en tu navegador web en `http://localhost:8501`.

---

## 🌟 Módulos y Capacidades

### 1. 🌳 Organigrama Interactivo
- **Visualización Jerárquica Fluida**: Zoom, arrastre (pan) y centrado automático.
- **Detalle por Cargo**: Muestra cantidad de colaboradores por posición (`👥 X ocupantes` o `⚠️ Vacante`).
- **Panel Lateral de Ocupantes**: Al hacer clic en cualquier cargo, se despliega quiénes lo ocupan, sus cédulas, correos, fechas de ingreso y cálculo automático de **antigüedad**.
- **Filtros Dinámicos**: Filtra por **Área/Gerencia**, por **Nivel LS** o usa el **buscador en tiempo real** por nombre o cédula.

### 2. 👥 Gestión y Carga de Datos (Excel & Edición en Vivo)
- **Carga Masiva en Excel (.xlsx)**: Sube archivos de actualización masiva.
- **Descarga de Plantilla Oficial**: Genera la plantilla Excel con las pestañas de `Cargos` y `Colaboradores` lista para diligenciar.
- **Edición en Vivo**: Formularios para crear, modificar líneas de reporte o dar de baja colaboradores y cargos sin necesidad de abrir Excel.

### 3. ✅ Aprobaciones Digitales (Cero Papel & Auditorías GMP)
- **Firma Electrónica Interna**: Los aprobadores (Dirección General, Talento Humano, etc.) validan el organigrama con un solo clic.
- **Sello Criptográfico Inmutable**: Genera un hash **SHA-256** único para trazabilidad y cumplimiento en auditorías de calidad (INVIMA/BPM/ISO).
- **Exportación en PDF Oficial**: Genera un PDF apaisado con membrete corporativo, tabla de ocupantes y el sello de aprobación digital listo para presentar a auditores sin necesidad de imprimir ni escanear.

### 4. 📄 Descripciones de Cargo & Asistente Inteligente
- **Repositorio Central**: Asocia descripciones estructuradas a cada cargo del organigrama.
- **Copiloto con IA (Gemini API) & Motor Farmacéutico Interno**:
  - Redacta automáticamente Misión, Responsabilidades con enfoque BPM, Formación, Experiencia, Competencias Técnicas y Organizacionales.
  - Funciona **100% offline** con el motor farmacéutico de La Santé o en línea conectando una API Key de Gemini.
- **Exportación a Word (.docx)**: Descarga el descriptivo formateado con membrete institucional, tablas y cuadro de firmas.

### 5. 📊 Analítica de Estructura y Headcount
- Métricas en tiempo real de colaboradores activos, vacantes y tasa de ocupación.
- Gráficos de distribución de personal por los **7 Niveles LS**.
- Antigüedad promedio general y desglosada por área organizacional.

---

## 🏷️ Clasificación Oficial de Niveles LS

La plataforma implementa de forma estricta los 7 niveles corporativos de La Santé con código de colores exclusivo:

1. 🟣 **Comite Ejecutivo**
2. 🔵 **Grupo Gerencial**
3. 🟢 **Coordinador/Supervisor**
4. 🟣 **Especialista**
5. 🟠 **Ventas**
6. 🔷 **Administrativo**
7. 🔘 **Operativo**

---

## 📁 Estructura del Proyecto

```
Proyecto 2/
├── app.py                      # Punto de entrada y navegación principal
├── config.py                   # Configuración, rutas, colores y Niveles LS
├── database.py                 # Capa de datos SQLite, cálculos de antigüedad y CRUD
├── demo_data.py                # Semilla de datos representativa de La Santé
├── iniciar_app.bat             # Lanzador rápido para Windows
├── components/
│   ├── visual_tree.py          # Motor interactivo de organigrama SVG / JS
│   ├── pdf_generator.py        # Generador de PDF oficial con sello digital (ReportLab)
│   └── docx_generator.py       # Generador de descriptivos en Word (python-docx)
├── modules/
│   ├── organigrama.py          # Interfaz del organigrama interactivo
│   ├── gestion_datos.py        # Módulo de Excel y mantenimiento de colaboradores
│   ├── aprobaciones.py         # Módulo de firmas electrónicas y PDF
│   └── descripciones_cargo.py  # Asistente de IA y repositorio de descriptivos
└── data/
    ├── lasante_org.db          # Base de datos local SQLite
    ├── exports/                # PDFs y documentos Word generados
    └── descripciones/          # Documentos adjuntos almacenados
```

---
*Desarrollado para la Dirección de Talento Humano y Compensación — Laboratorios La Santé S.A.*
