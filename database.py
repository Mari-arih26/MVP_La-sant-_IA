"""
Gestión de Base de Datos SQLite, modelos y operaciones CRUD para La Santé.
"""
import sqlite3
import hashlib
from datetime import datetime, date
from pathlib import Path
from typing import List, Dict, Any, Optional
import pandas as pd
from config import DB_PATH, NIVELES_LS

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Crea las tablas necesarias si no existen."""
    conn = get_connection()
    cursor = conn.cursor()

    # Tabla de Cargos (Posiciones de la Estructura)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS cargos (
        id TEXT PRIMARY KEY,
        nombre_cargo TEXT NOT NULL,
        area TEXT NOT NULL,
        departamento TEXT,
        reporta_a TEXT,
        nivel_ls TEXT NOT NULL,
        mision TEXT,
        requisitos_educacion TEXT,
        experiencia_minima TEXT,
        competencias_clave TEXT,
        archivo_descripcion TEXT,
        fecha_creacion TEXT,
        fecha_actualizacion TEXT,
        FOREIGN KEY (reporta_a) REFERENCES cargos (id)
    );
    """)

    # Tabla de Colaboradores (Ocupantes reales)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS colaboradores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        documento TEXT UNIQUE NOT NULL,
        nombre_completo TEXT NOT NULL,
        cargo_id TEXT NOT NULL,
        correo TEXT,
        sede TEXT DEFAULT 'Planta Bogotá',
        fecha_ingreso TEXT NOT NULL,
        estado TEXT DEFAULT 'Activo',
        FOREIGN KEY (cargo_id) REFERENCES cargos (id) ON DELETE CASCADE
    );
    """)

    # Tabla de Versiones y Aprobaciones Digitales (Trazabilidad y firmas)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS aprobaciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version TEXT NOT NULL,
        area_alcance TEXT NOT NULL,
        solicitado_por TEXT NOT NULL,
        aprobado_por TEXT,
        cargo_aprobador TEXT,
        estado TEXT NOT NULL,
        fecha_solicitud TEXT,
        fecha_aprobacion TEXT,
        hash_verificacion TEXT,
        comentarios_cambios TEXT,
        archivo_pdf TEXT
    );
    """)

    # Tabla de Descripciones de Cargo estructuradas
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS descripciones_cargo (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cargo_id TEXT NOT NULL,
        version_doc TEXT DEFAULT 'v1.0',
        mision TEXT,
        responsabilidades TEXT,
        formacion_academica TEXT,
        experiencia TEXT,
        competencias_tecnicas TEXT,
        competencias_organizacionales TEXT,
        indicadores_gestion TEXT,
        autor TEXT,
        fecha_actualizacion TEXT,
        FOREIGN KEY (cargo_id) REFERENCES cargos (id) ON DELETE CASCADE
    );
    """)

    conn.commit()
    conn.close()

# ----------------- CÁLCULOS Y UTILIDADES -----------------

def calcular_antiguedad(fecha_ingreso_str: str) -> Dict[str, Any]:
    """Calcula años y meses de antigüedad desde la fecha de ingreso."""
    try:
        f_ingreso = datetime.strptime(fecha_ingreso_str, "%Y-%m-%d").date()
        hoy = date.today()
        dias_totales = (hoy - f_ingreso).days
        anios = dias_totales // 365
        meses = (dias_totales % 365) // 30
        
        texto_antiguedad = f"{anios} a" if anios > 0 else ""
        if meses > 0:
            texto_antiguedad += f" {meses} m" if texto_antiguedad else f"{meses} m"
        if not texto_antiguedad:
            texto_antiguedad = "Reciente"
            
        return {
            "anios": anios,
            "meses": meses,
            "dias_totales": dias_totales,
            "texto": texto_antiguedad.strip()
        }
    except Exception:
        return {"anios": 0, "meses": 0, "dias_totales": 0, "texto": "N/D"}

# ----------------- CONSULTAS DE CARGOS Y ÁRBOL -----------------

def get_todos_los_cargos(filtro_area: Optional[str] = None, filtro_nivel: Optional[str] = None) -> List[Dict[str, Any]]:
    """Retorna todos los cargos enriquecidos con su cantidad de ocupantes."""
    conn = get_connection()
    query = """
    SELECT 
        c.*,
        COUNT(col.id) as total_ocupantes,
        p.nombre_cargo as nombre_cargo_superior
    FROM cargos c
    LEFT JOIN colaboradores col ON c.id = col.cargo_id AND col.estado = 'Activo'
    LEFT JOIN cargos p ON c.reporta_a = p.id
    WHERE 1=1
    """
    params = []
    if filtro_area and filtro_area != "Todas":
        query += " AND c.area = ?"
        params.append(filtro_area)
    if filtro_nivel and filtro_nivel != "Todos":
        query += " AND c.nivel_ls = ?"
        params.append(filtro_nivel)

    query += " GROUP BY c.id ORDER BY c.nivel_ls, c.nombre_cargo"
    
    cursor = conn.cursor()
    cursor.execute(query, params)
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

def get_cargo_por_id(cargo_id: str) -> Optional[Dict[str, Any]]:
    """Obtiene el detalle de un cargo específico junto con sus ocupantes."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT c.*, p.nombre_cargo as nombre_cargo_superior 
        FROM cargos c 
        LEFT JOIN cargos p ON c.reporta_a = p.id 
        WHERE c.id = ?
    """, (cargo_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
    
    cargo = dict(row)
    
    # Obtener ocupantes
    cursor.execute("""
        SELECT * FROM colaboradores 
        WHERE cargo_id = ? AND estado = 'Activo' 
        ORDER BY fecha_ingreso ASC
    """, (cargo_id,))
    ocupantes = []
    for r in cursor.fetchall():
        oc = dict(r)
        oc["antiguedad"] = calcular_antiguedad(oc["fecha_ingreso"])
        ocupantes.append(oc)
        
    cargo["ocupantes"] = ocupantes
    cargo["total_ocupantes"] = len(ocupantes)
    conn.close()
    return cargo

def get_areas() -> List[str]:
    """Retorna las áreas únicas registradas."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT DISTINCT area FROM cargos WHERE area IS NOT NULL ORDER BY area")
    areas = [r["area"] for r in cursor.fetchall()]
    conn.close()
    return areas

def get_arbol_jerarquico(raiz_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """Construye la estructura de árbol anidado para renderizar el organigrama interactivo."""
    todos = get_todos_los_cargos()
    
    # Obtener ocupantes de todos los cargos de una vez
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, documento, nombre_completo, cargo_id, correo, sede, fecha_ingreso 
        FROM colaboradores 
        WHERE estado = 'Activo'
    """)
    colabs_by_cargo = {}
    for r in cursor.fetchall():
        cid = r["cargo_id"]
        c_dict = dict(r)
        c_dict["antiguedad"] = calcular_antiguedad(c_dict["fecha_ingreso"])
        colabs_by_cargo.setdefault(cid, []).append(c_dict)
    conn.close()

    # Mapear por ID
    nodos = {}
    for c in todos:
        cid = c["id"]
        ocupantes = colabs_by_cargo.get(cid, [])
        nodos[cid] = {
            "id": cid,
            "name": c["nombre_cargo"],
            "area": c["area"],
            "nivel_ls": c["nivel_ls"],
            "reporta_a": c["reporta_a"],
            "total_ocupantes": len(ocupantes),
            "ocupantes": ocupantes,
            "children": []
        }

    # Armar árbol
    raices = []
    for cid, node in nodos.items():
        parent_id = node["reporta_a"]
        if parent_id and parent_id in nodos and parent_id != cid:
            nodos[parent_id]["children"].append(node)
        else:
            raices.append(node)

    if raiz_id and raiz_id in nodos:
        return [nodos[raiz_id]]
    return raices

# ----------------- OPERACIONES CRUD CARGOS -----------------

def guardar_cargo(datos: Dict[str, Any], es_nuevo: bool = True) -> bool:
    """Inserta o actualiza un cargo."""
    conn = get_connection()
    cursor = conn.cursor()
    ahora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    if es_nuevo:
        cursor.execute("""
            INSERT INTO cargos (
                id, nombre_cargo, area, departamento, reporta_a, nivel_ls,
                mision, requisitos_educacion, experiencia_minima, competencias_clave,
                fecha_creacion, fecha_actualizacion
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            datos["id"].strip(),
            datos["nombre_cargo"].strip(),
            datos["area"].strip(),
            datos.get("departamento", "").strip(),
            datos.get("reporta_a") if datos.get("reporta_a") else None,
            datos["nivel_ls"],
            datos.get("mision", ""),
            datos.get("requisitos_educacion", ""),
            datos.get("experiencia_minima", ""),
            datos.get("competencias_clave", ""),
            ahora, ahora
        ))
    else:
        cursor.execute("""
            UPDATE cargos SET
                nombre_cargo = ?,
                area = ?,
                departamento = ?,
                reporta_a = ?,
                nivel_ls = ?,
                mision = ?,
                requisitos_educacion = ?,
                experiencia_minima = ?,
                competencias_clave = ?,
                fecha_actualizacion = ?
            WHERE id = ?
        """, (
            datos["nombre_cargo"].strip(),
            datos["area"].strip(),
            datos.get("departamento", "").strip(),
            datos.get("reporta_a") if datos.get("reporta_a") else None,
            datos["nivel_ls"],
            datos.get("mision", ""),
            datos.get("requisitos_educacion", ""),
            datos.get("experiencia_minima", ""),
            datos.get("competencias_clave", ""),
            ahora,
            datos["id"].strip()
        ))
    
    conn.commit()
    conn.close()
    return True

def eliminar_cargo(cargo_id: str) -> bool:
    """Elimina un cargo reasignando hijos al superior."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Obtener el padre del que se eliminará
    cursor.execute("SELECT reporta_a FROM cargos WHERE id = ?", (cargo_id,))
    padre = cursor.fetchone()
    nuevo_padre = padre["reporta_a"] if padre else None
    
    # Reasignar hijos
    cursor.execute("UPDATE cargos SET reporta_a = ? WHERE reporta_a = ?", (nuevo_padre, cargo_id))
    
    # Eliminar cargo
    cursor.execute("DELETE FROM cargos WHERE id = ?", (cargo_id,))
    conn.commit()
    conn.close()
    return True

# ----------------- OPERACIONES CRUD COLABORADORES -----------------

def get_colaboradores(filtro_area: Optional[str] = None, busqueda: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_connection()
    query = """
    SELECT 
        col.*,
        c.nombre_cargo,
        c.area,
        c.nivel_ls
    FROM colaboradores col
    JOIN cargos c ON col.cargo_id = c.id
    WHERE col.estado = 'Activo'
    """
    params = []
    if filtro_area and filtro_area != "Todas":
        query += " AND c.area = ?"
        params.append(filtro_area)
    if busqueda:
        query += " AND (col.nombre_completo LIKE ? OR col.documento LIKE ? OR c.nombre_cargo LIKE ?)"
        term = f"%{busqueda}%"
        params.extend([term, term, term])
        
    query += " ORDER BY c.area, col.nombre_completo"
    cursor = conn.cursor()
    cursor.execute(query, params)
    rows = []
    for r in cursor.fetchall():
        item = dict(r)
        item["antiguedad"] = calcular_antiguedad(item["fecha_ingreso"])
        rows.append(item)
    conn.close()
    return rows

def guardar_colaborador(datos: Dict[str, Any], es_nuevo: bool = True) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    correo = (datos.get("correo") or "").strip()
    sede = (datos.get("sede") or "Planta Bogotá").strip()
    estado = (datos.get("estado") or "Activo").strip()
    
    if es_nuevo:
        cursor.execute("""
            INSERT INTO colaboradores (
                documento, nombre_completo, cargo_id, correo, sede, fecha_ingreso, estado
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            str(datos["documento"]).strip(),
            datos["nombre_completo"].strip(),
            datos["cargo_id"].strip(),
            correo,
            sede,
            datos["fecha_ingreso"],
            estado
        ))
    else:
        cursor.execute("""
            UPDATE colaboradores SET
                nombre_completo = ?,
                cargo_id = ?,
                correo = ?,
                sede = ?,
                fecha_ingreso = ?,
                estado = ?
            WHERE documento = ?
        """, (
            datos["nombre_completo"].strip(),
            datos["cargo_id"].strip(),
            correo,
            sede,
            datos["fecha_ingreso"],
            estado,
            str(datos["documento"]).strip()
        ))
    conn.commit()
    conn.close()
    return True

def eliminar_colaborador(documento: str) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM colaboradores WHERE documento = ?", (str(documento).strip(),))
    conn.commit()
    conn.close()
    return True

# ----------------- FLUJO DE APROBACIÓN Y FIRMA DIGITAL -----------------

def crear_solicitud_aprobacion(version: str, area_alcance: str, solicitado_por: str, comentarios: str) -> int:
    conn = get_connection()
    cursor = conn.cursor()
    ahora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute("""
        INSERT INTO aprobaciones (
            version, area_alcance, solicitado_por, estado, fecha_solicitud, comentarios_cambios
        ) VALUES (?, ?, ?, 'En Revisión', ?, ?)
    """, (version, area_alcance, solicitado_por, ahora, comentarios))
    conn.commit()
    solicitud_id = cursor.lastrowid
    conn.close()
    return solicitud_id

def firmar_y_aprobar_version(aprobacion_id: int, aprobado_por: str, cargo_aprobador: str, archivo_pdf: Optional[str] = None) -> str:
    """Genera hash SHA-256 inmutable de aprobación y sella la versión."""
    conn = get_connection()
    cursor = conn.cursor()
    ahora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Generar sello criptográfico
    sello_raw = f"LA_SANTE|{aprobacion_id}|{aprobado_por}|{cargo_aprobador}|{ahora}"
    hash_verificacion = hashlib.sha256(sello_raw.encode("utf-8")).hexdigest().upper()
    
    cursor.execute("""
        UPDATE aprobaciones SET
            aprobado_por = ?,
            cargo_aprobador = ?,
            estado = 'Aprobado Oficial',
            fecha_aprobacion = ?,
            hash_verificacion = ?,
            archivo_pdf = COALESCE(?, archivo_pdf)
        WHERE id = ?
    """, (aprobado_por, cargo_aprobador, ahora, hash_verificacion, archivo_pdf, aprobacion_id))
    
    conn.commit()
    conn.close()
    return hash_verificacion

def get_historial_aprobaciones() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM aprobaciones ORDER BY id DESC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

# ----------------- DESCRIPCIONES DE CARGO -----------------

def guardar_descripcion_cargo(datos: Dict[str, Any]) -> int:
    conn = get_connection()
    cursor = conn.cursor()
    ahora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute("""
        INSERT INTO descripciones_cargo (
            cargo_id, version_doc, mision, responsabilidades,
            formacion_academica, experiencia, competencias_tecnicas,
            competencias_organizacionales, indicadores_gestion, autor, fecha_actualizacion
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        datos["cargo_id"],
        datos.get("version_doc", "v1.0"),
        datos.get("mision", ""),
        datos.get("responsabilidades", ""),
        datos.get("formacion_academica", ""),
        datos.get("experiencia", ""),
        datos.get("competencias_tecnicas", ""),
        datos.get("competencias_organizacionales", ""),
        datos.get("indicadores_gestion", ""),
        datos.get("autor", "Talento Humano La Santé"),
        ahora
    ))
    conn.commit()
    desc_id = cursor.lastrowid
    conn.close()
    return desc_id

def get_descripcion_cargo(cargo_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM descripciones_cargo 
        WHERE cargo_id = ? 
        ORDER BY id DESC LIMIT 1
    """, (cargo_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None
