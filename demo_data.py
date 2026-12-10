"""
Carga de datos iniciales demostrativos de Laboratorios La Santé.
Estructura representativa farmacéutica con los 7 Niveles LS exactos.
"""
from database import init_db, guardar_cargo, guardar_colaborador, firmar_y_aprobar_version, guardar_descripcion_cargo, get_connection

def cargar_datos_demo(forzar_recarga: bool = False):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM cargos")
    count = cursor.fetchone()[0]
    conn.close()

    if count > 0 and not forzar_recarga:
        return  # Ya existen datos

    if forzar_recarga:
        conn = get_connection()
        conn.cursor().executescript("""
            DELETE FROM colaboradores;
            DELETE FROM cargos;
            DELETE FROM aprobaciones;
            DELETE FROM descripciones_cargo;
        """)
        conn.commit()
        conn.close()

    # 1. Cargos Organizacionales La Santé
    cargos = [
        # Nivel Comité Ejecutivo
        {
            "id": "DIR-GEN",
            "nombre_cargo": "Dirección General",
            "area": "Presidencia & Dirección General",
            "departamento": "Dirección General",
            "reporta_a": None,
            "nivel_ls": "Comite Ejecutivo",
            "mision": "Definir la estrategia corporativa, velar por la rentabilidad y el cumplimiento regulatorio global de Laboratorios La Santé.",
            "requisitos_educacion": "Profesional en Administración, Ingeniería o Química Farmacéutica con Maestría (MBA o afín).",
            "experiencia_minima": "Más de 12 años en dirección general en la industria farmacéutica.",
            "competencias_clave": "Visión Estratégica, Liderazgo Transformacional, Negociación de Alto Nivel."
        },
        {
            "id": "DIR-TEC-CAL",
            "nombre_cargo": "Dirección Técnica y Calidad",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Dirección Técnica",
            "reporta_a": "DIR-GEN",
            "nivel_ls": "Comite Ejecutivo",
            "mision": "Garantizar el cumplimiento estricto de las Buenas Prácticas de Manufactura (BPM/GMP) y los estándares de calidad ante entidades regulatorias (INVIMA, FDA, etc.).",
            "requisitos_educacion": "Químico Farmacéutico graduado con posgrado en Garantía de Calidad o Gerencia Farmacéutica.",
            "experiencia_minima": "10 años en áreas técnicas y aseguramiento de calidad farmacéutica.",
            "competencias_clave": "Rigor Técnico, Aseguramiento de Calidad, Gestión de Riesgos, Liderazgo."
        },
        {
            "id": "DIR-IND-PROD",
            "nombre_cargo": "Dirección Industrial y Operaciones",
            "area": "Operaciones y Manufactura",
            "departamento": "Dirección Industrial",
            "reporta_a": "DIR-GEN",
            "nivel_ls": "Comite Ejecutivo",
            "mision": "Dirigir los procesos de manufactura, mantenimiento, compras productivas y cadena de suministro de productos farmacéuticos.",
            "requisitos_educacion": "Ingeniero Químico, Industrial o Químico Farmacéutico con posgrado en Operaciones.",
            "experiencia_minima": "10 años liderando plantas de producción farmacéutica.",
            "competencias_clave": "Excelencia Operacional, Lean Manufacturing, Gestión de Costos, Liderazgo."
        },
        {
            "id": "DIR-COM",
            "nombre_cargo": "Dirección Comercial y Mercadeo",
            "area": "Comercial y Mercadeo",
            "departamento": "Dirección Comercial",
            "reporta_a": "DIR-GEN",
            "nivel_ls": "Comite Ejecutivo",
            "mision": "Liderar la estrategia comercial, posicionamiento de marcas y cumplimiento de presupuestos de ventas en canales éticos y OTC.",
            "requisitos_educacion": "Profesional en Mercadeo, Administración o carreras de la salud con posgrado en Dirección Comercial.",
            "experiencia_minima": "10 años en ventas y mercadeo en laboratorios farmacéuticos.",
            "competencias_clave": "Orientación a Resultados, Estrategia Comercial, Liderazgo de Equipos de Venta."
        },
        {
            "id": "DIR-TH",
            "nombre_cargo": "Dirección de Talento Humano",
            "area": "Talento Humano y Organización",
            "departamento": "Dirección de Talento Humano",
            "reporta_a": "DIR-GEN",
            "nivel_ls": "Comite Ejecutivo",
            "mision": "Liderar la estrategia de capital humano, cultura, clima, compensación y desarrollo organizacional para el crecimiento de La Santé.",
            "requisitos_educacion": "Profesional en Psicología, Administración o Ingeniería con especialización en Gestión Humana.",
            "experiencia_minima": "8 años liderando áreas de Talento Humano.",
            "competencias_clave": "Desarrollo Organizacional, Gestión del Cambio, Negociación, Empatía Estratégica."
        },

        # Nivel Grupo Gerencial
        {
            "id": "GER-GAR-CAL",
            "nombre_cargo": "Gerencia de Garantía de Calidad",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Garantía de Calidad",
            "reporta_a": "DIR-TEC-CAL",
            "nivel_ls": "Grupo Gerencial",
            "mision": "Administrar el sistema de gestión de calidad, auditorías internas y validación de procesos farmacéuticos.",
            "requisitos_educacion": "Químico Farmacéutico con especialización en Calidad.",
            "experiencia_minima": "6 años en sistemas de calidad farmacéuticos.",
            "competencias_clave": "Auditorías BPM, Control Estadístico, Toma de Decisiones, Trabajo en Equipo."
        },
        {
            "id": "GER-REG",
            "nombre_cargo": "Gerencia de Asuntos Regulatorios",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Asuntos Regulatorios",
            "reporta_a": "DIR-TEC-CAL",
            "nivel_ls": "Grupo Gerencial",
            "mision": "Gestionar la obtención, renovación y modificaciones de registros sanitarios de medicamentos ante el INVIMA y autoridades sanitarias.",
            "requisitos_educacion": "Químico Farmacéutico con posgrado en Derecho Farmacéutico o Asuntos Regulatorios.",
            "experiencia_minima": "6 años en registros sanitarios.",
            "competencias_clave": "Normatividad Farmacéutica, Negociación Regulatoria, Gestión Documental."
        },
        {
            "id": "GER-PROD",
            "nombre_cargo": "Gerencia de Planta y Producción",
            "area": "Operaciones y Manufactura",
            "departamento": "Producción",
            "reporta_a": "DIR-IND-PROD",
            "nivel_ls": "Grupo Gerencial",
            "mision": "Coordinar la fabricación de formas farmacéuticas sólidas, líquidas y estériles cumpliendo el plan maestro de producción.",
            "requisitos_educacion": "Químico Farmacéutico o Ingeniero Químico.",
            "experiencia_minima": "7 años en jefatura o gerencia de planta farmacéutica.",
            "competencias_clave": "Planificación de Producción, Seguridad Industrial, BPM, Liderazgo."
        },
        {
            "id": "GER-NAL-VENT",
            "nombre_cargo": "Gerencia Nacional de Ventas",
            "area": "Comercial y Mercadeo",
            "departamento": "Ventas",
            "reporta_a": "DIR-COM",
            "nivel_ls": "Grupo Gerencial",
            "mision": "Alcanzar los objetivos de colocación de productos, gestión de fuerza de ventas nacional y negociación con distribuidores y cadenas.",
            "requisitos_educacion": "Profesional en Administración, Mercadeo o afines con especialización comercial.",
            "experiencia_minima": "7 años en gerencia de ventas farmacéuticas.",
            "competencias_clave": "Manejo de Cuentas Clave, Liderazgo de Fuerza de Ventas, Análisis de Mercados."
        },
        {
            "id": "GER-TH",
            "nombre_cargo": "Gerencia de Talento Humano",
            "area": "Talento Humano y Organización",
            "departamento": "Gestión del Talento",
            "reporta_a": "DIR-TH",
            "nivel_ls": "Grupo Gerencial",
            "mision": "Ejecutar los subsistemas de atracción, compensación, nómina, capacitación y bienestar del personal de La Santé.",
            "requisitos_educacion": "Profesional en Psicología, Administración o Ingeniería Industrial.",
            "experiencia_minima": "5 años en gerencia de RRHH.",
            "competencias_clave": "Compensación Estratégica, Clima Organizacional, Legislación Laboral."
        },

        # Nivel Coordinador/Supervisor
        {
            "id": "COORD-VAL",
            "nombre_cargo": "Coordinación de Validaciones",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Garantía de Calidad",
            "reporta_a": "GER-GAR-CAL",
            "nivel_ls": "Coordinador/Supervisor",
            "mision": "Coordinar y ejecutar protocolos de calificación de equipos, sistemas críticos y validación de procesos de manufactura y limpieza.",
            "requisitos_educacion": "Químico Farmacéutico o Ingeniero Químico.",
            "experiencia_minima": "4 años en validaciones farmacéuticas.",
            "competencias_clave": "Protocolos de Calificación, Redacción Técnica, Pensamiento Analítico."
        },
        {
            "id": "SUPERV-SOL",
            "nombre_cargo": "Supervisión de Formas Sólidas",
            "area": "Operaciones y Manufactura",
            "departamento": "Producción",
            "reporta_a": "GER-PROD",
            "nivel_ls": "Coordinador/Supervisor",
            "mision": "Supervisar las líneas de granulación, compresión, recubrimiento y acondicionado primario garantizando el cumplimiento de órdenes de producción.",
            "requisitos_educacion": "Químico Farmacéutico o Tecnólogo Químico Industrial.",
            "experiencia_minima": "3 años en supervisión de producción farmacéutica.",
            "competencias_clave": "Manejo de Personal en Turnos, BPM, Productividad en Planta."
        },
        {
            "id": "SUP-VENT-BOG",
            "nombre_cargo": "Supervisión Regional de Ventas Bogotá",
            "area": "Comercial y Mercadeo",
            "departamento": "Ventas",
            "reporta_a": "GER-NAL-VENT",
            "nivel_ls": "Coordinador/Supervisor",
            "mision": "Supervisar y acompañar al equipo de representantes médicos y asesores en terreno para el logro de cuotas en Bogotá y Cundinamarca.",
            "requisitos_educacion": "Profesional en Mercadeo, Administración o afines.",
            "experiencia_minima": "4 años en ventas médicas y supervisión.",
            "competencias_clave": "Coaching Comercial, Manejo de KPI de Visita Médica, Orientación al Cliente."
        },
        {
            "id": "COORD-COMP",
            "nombre_cargo": "Coordinación de Compensación y Estructura",
            "area": "Talento Humano y Organización",
            "departamento": "Gestión del Talento",
            "reporta_a": "GER-TH",
            "nivel_ls": "Coordinador/Supervisor",
            "mision": "Administrar la escala salarial, bandas, organigramas, descripciones de cargo, equidad interna y beneficios de La Santé.",
            "requisitos_educacion": "Profesional en Ingeniería Industrial, Economía o Administración.",
            "experiencia_minima": "4 años en compensación, nómina y desarrollo organizacional.",
            "competencias_clave": "Analítica Salarial, Valoración de Cargos, Metodología Hay/Mercer, Excel Avanzado."
        },

        # Nivel Especialista
        {
            "id": "ESP-VAL",
            "nombre_cargo": "Especialista en Validación de Procesos",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Garantía de Calidad",
            "reporta_a": "COORD-VAL",
            "nivel_ls": "Especialista",
            "mision": "Diseñar y ejecutar pruebas de validación de procesos productivos, limpieza y sistemas de agua para uso farmacéutico.",
            "requisitos_educacion": "Químico Farmacéutico.",
            "experiencia_minima": "3 años en validación farmacéutica.",
            "competencias_clave": "Metrología, Análisis de Datos Fisicoquímicos, Redacción de Informes."
        },
        {
            "id": "ANAL-CAL",
            "nombre_cargo": "Analista Fisicoquímico de Calidad",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Control de Calidad",
            "reporta_a": "COORD-VAL",
            "nivel_ls": "Especialista",
            "mision": "Realizar análisis fisicoquímicos a materias primas, producto en proceso y producto terminado utilizando HPLC, UV y disolución.",
            "requisitos_educacion": "Químico o Químico Farmacéutico.",
            "experiencia_minima": "2 años en laboratorio de control de calidad farmacéutico.",
            "competencias_clave": "Manejo de HPLC, Farmacopeas (USP/BP), Buenas Prácticas de Laboratorio (BPL)."
        },
        {
            "id": "ESP-REG",
            "nombre_cargo": "Especialista de Registros Sanitarios",
            "area": "Técnica y Aseguramiento de Calidad",
            "departamento": "Asuntos Regulatorios",
            "reporta_a": "GER-REG",
            "nivel_ls": "Especialista",
            "mision": "Estructurar y radicar expedientes técnicos de medicamentos de síntesis química y fitoterapéuticos ante el INVIMA.",
            "requisitos_educacion": "Químico Farmacéutico.",
            "experiencia_minima": "3 años en preparación de expedientes CTD ante INVIMA.",
            "competencias_clave": "Formato CTD, Farmacovigilancia, Normativa Decreto 677 y afines."
        },
        {
            "id": "ESP-COMP",
            "nombre_cargo": "Especialista en Compensación y Beneficios",
            "area": "Talento Humano y Organización",
            "departamento": "Gestión del Talento",
            "reporta_a": "COORD-COMP",
            "nivel_ls": "Especialista",
            "mision": "Analizar encuestas salariales del sector farmacéutico, diseñar planes de incentivos y costear estructuras de cargos.",
            "requisitos_educacion": "Ingeniero Industrial, Economista o Administrador con énfasis en compensación.",
            "experiencia_minima": "3 años en compensación y beneficios.",
            "competencias_clave": "Estudios Salariales, Modelación Financiera, Gestión de Bandas Salariales."
        },

        # Nivel Ventas
        {
            "id": "REP-MED",
            "nombre_cargo": "Representante de Ventas Médica",
            "area": "Comercial y Mercadeo",
            "departamento": "Ventas",
            "reporta_a": "SUP-VENT-BOG",
            "nivel_ls": "Ventas",
            "mision": "Promocionar el portafolio de medicamentos éticos ante médicos especialistas y generales, generando prescripción y ventas.",
            "requisitos_educacion": "Profesional o Técnico en Visita Médica, Mercadeo o carreras afines.",
            "experiencia_minima": "2 años en visita médica farmacéutica.",
            "competencias_clave": "Habilidades de Comunicación Médica, Negociación, Cumplimiento de Presupuestos."
        },
        {
            "id": "REP-FAR",
            "nombre_cargo": "Asesor Comercial de Cadenas e Institucional",
            "area": "Comercial y Mercadeo",
            "departamento": "Ventas",
            "reporta_a": "SUP-VENT-BOG",
            "nivel_ls": "Ventas",
            "mision": "Gestionar pedidos, rotación de producto y acuerdos comerciales en farmacias independientes y distribuidores.",
            "requisitos_educacion": "Tecnólogo en Mercadeo, Administración o afines.",
            "experiencia_minima": "2 años en ventas de consumo masivo o farmacéutico.",
            "competencias_clave": "Servicio al Cliente, Cierre de Ventas, Merchandising Farmacéutico."
        },

        # Nivel Administrativo
        {
            "id": "ANAL-TH",
            "nombre_cargo": "Asistente de Talento Humano y Nómina",
            "area": "Talento Humano y Organización",
            "departamento": "Gestión del Talento",
            "reporta_a": "COORD-COMP",
            "nivel_ls": "Administrativo",
            "mision": "Apoyar la liquidación de novedades de nómina, archivo de hojas de vida, afiliaciones a seguridad social y certificados laborales.",
            "requisitos_educacion": "Tecnólogo o profesional junior en Gestión Humana o Contabilidad.",
            "experiencia_minima": "1 año en procesos operativos de talento humano.",
            "competencias_clave": "Atención al Detalle, Servicio al Colaborador, Confidencialidad."
        },
        {
            "id": "PAS-COMP",
            "nombre_cargo": "Pasante de Compensación y Desarrollo Organizacional",
            "area": "Talento Humano y Organización",
            "departamento": "Gestión del Talento",
            "reporta_a": "COORD-COMP",
            "nivel_ls": "Administrativo",
            "mision": "Apoyar la actualización y digitalización de organigramas interactivos, descripciones de cargo y tableros de control de compensación.",
            "requisitos_educacion": "Estudiante de últimos semestres de Ingeniería Industrial, Administración o Psicología Organizacional.",
            "experiencia_minima": "Práctica universitaria.",
            "competencias_clave": "Proactividad, Manejo de Herramientas Digitales, Capacidad de Aprendizaje."
        },

        # Nivel Operativo
        {
            "id": "OPER-GRAN",
            "nombre_cargo": "Operario de Granulación y Compresión",
            "area": "Operaciones y Manufactura",
            "departamento": "Producción",
            "reporta_a": "SUPERV-SOL",
            "nivel_ls": "Operativo",
            "mision": "Operar equipos de mezclado, granulación y tableteadoras garantizando despejes de línea y pesajes según órdenes de fabricación.",
            "requisitos_educacion": "Bachiller Académico o Técnico en Procesos Industriales.",
            "experiencia_minima": "1 año en planta de manufactura farmacéutica o de alimentos.",
            "competencias_clave": "BPM, Disciplina Operacional, Diligenciamiento de Batch Records."
        },
        {
            "id": "OPER-BLIS",
            "nombre_cargo": "Operario de Acondicionamiento y Blister",
            "area": "Operaciones y Manufactura",
            "departamento": "Producción",
            "reporta_a": "SUPERV-SOL",
            "nivel_ls": "Operativo",
            "mision": "Operar máquinas blisteras y estuchadoras, garantizando codificado de lote, fecha de vencimiento y empaque final de medicamentos.",
            "requisitos_educacion": "Bachiller Académico o Técnico.",
            "experiencia_minima": "1 año en líneas de empaque farmacéutico.",
            "competencias_clave": "Inspección Visual, Concentración, Trabajo en Equipo."
        }
    ]

    for c in cargos:
        guardar_cargo(c, es_nuevo=True)

    # 2. Colaboradores de Muestra (Ocupantes con Fechas de Ingreso y Datos Reales)
    colaboradores = [
        # Dirección General
        {"documento": "80123456", "nombre_completo": "Carlos Alberto Restrepo Gómez", "cargo_id": "DIR-GEN", "correo": "carlos.restrepo@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2015-03-01"},
        
        # Direcciones
        {"documento": "52896541", "nombre_completo": "Dra. María Jimena Valencia", "cargo_id": "DIR-TEC-CAL", "correo": "maria.valencia@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2018-07-15"},
        {"documento": "79456123", "nombre_completo": "Ing. Fernando Morales Silva", "cargo_id": "DIR-IND-PROD", "correo": "fernando.morales@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2016-11-20"},
        {"documento": "80789456", "nombre_completo": "Rodrigo Andrés Casas", "cargo_id": "DIR-COM", "correo": "rodrigo.casas@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2019-02-10"},
        {"documento": "53147852", "nombre_completo": "Dra. Claudia Patricia Herrera", "cargo_id": "DIR-TH", "correo": "claudia.herrera@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2017-09-01"},

        # Gerencias
        {"documento": "52987123", "nombre_completo": "Ana Lucía Cárdenas", "cargo_id": "GER-GAR-CAL", "correo": "ana.cardenas@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2020-04-12"},
        {"documento": "53014789", "nombre_completo": "Diana Marcela Ospina", "cargo_id": "GER-REG", "correo": "diana.ospina@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2019-08-01"},
        {"documento": "80321654", "nombre_completo": "Héctor Fabio Quintero", "cargo_id": "GER-PROD", "correo": "hector.quintero@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2017-05-15"},
        {"documento": "79654987", "nombre_completo": "Guillermo Pardo Santos", "cargo_id": "GER-NAL-VENT", "correo": "guillermo.pardo@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2021-01-18"},
        {"documento": "52654321", "nombre_completo": "Paola Andrea Mendoza", "cargo_id": "GER-TH", "correo": "paola.mendoza@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2020-06-01"},

        # Coordinaciones
        {"documento": "1018456789", "nombre_completo": "Julián Esteban Rivera", "cargo_id": "COORD-VAL", "correo": "julian.rivera@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2021-09-01"},
        {"documento": "79874521", "nombre_completo": "Jorge Eduardo Rincón", "cargo_id": "SUPERV-SOL", "correo": "jorge.rincon@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2018-10-15"},
        {"documento": "80654123", "nombre_completo": "Mauricio Beltrán Gómez", "cargo_id": "SUP-VENT-BOG", "correo": "mauricio.beltran@lasante.com.co", "sede": "Bogotá", "fecha_ingreso": "2022-03-01"},
        {"documento": "1020789456", "nombre_completo": "Camila Sofía Vargas", "cargo_id": "COORD-COMP", "correo": "camila.vargas@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2021-11-15"},

        # Especialistas
        {"documento": "1032456781", "nombre_completo": "Andrés Felipe Castro", "cargo_id": "ESP-VAL", "correo": "andres.castro@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2023-02-01"},
        {"documento": "1019876543", "nombre_completo": "Laura Viviana Romero", "cargo_id": "ANAL-CAL", "correo": "laura.romero@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2022-08-16"},
        {"documento": "1022334455", "nombre_completo": "Nicolás David Prieto", "cargo_id": "ANAL-CAL", "correo": "nicolas.prieto@lasante.com.co", "sede": "Planta Bogotá", "fecha_ingreso": "2024-01-10"},
        {"documento": "1014789654", "nombre_completo": "Silvia Juliana Duarte", "cargo_id": "ESP-REG", "correo": "silvia.duarte@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2023-05-02"},
        {"documento": "1016543210", "nombre_completo": "Mateo Alejandro Suárez", "cargo_id": "ESP-COMP", "correo": "mateo.suarez@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2023-09-18"},

        # Ventas (Varios ocupantes por cargo)
        {"documento": "1015632147", "nombre_completo": "Alejandro Ruiz Peña", "cargo_id": "REP-MED", "correo": "alejandro.ruiz@lasante.com.co", "sede": "Bogotá Norte", "fecha_ingreso": "2022-04-01"},
        {"documento": "1023654987", "nombre_completo": "Catalina Benítez León", "cargo_id": "REP-MED", "correo": "catalina.benitez@lasante.com.co", "sede": "Bogotá Sur", "fecha_ingreso": "2023-06-15"},
        {"documento": "1030147852", "nombre_completo": "Gabriel José Rojas", "cargo_id": "REP-MED", "correo": "gabriel.rojas@lasante.com.co", "sede": "Bogotá Centro", "fecha_ingreso": "2024-02-01"},
        {"documento": "1018965412", "nombre_completo": "Daniela Marín Toro", "cargo_id": "REP-FAR", "correo": "daniela.marin@lasante.com.co", "sede": "Cundinamarca", "fecha_ingreso": "2023-03-10"},
        {"documento": "1025896321", "nombre_completo": "Óscar Iván Guzmán", "cargo_id": "REP-FAR", "correo": "oscar.guzman@lasante.com.co", "sede": "Bogotá", "fecha_ingreso": "2024-05-20"},

        # Administrativo
        {"documento": "1012345678", "nombre_completo": "Jessica Paola Martínez", "cargo_id": "ANAL-TH", "correo": "jessica.martinez@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2024-03-01"},
        {"documento": "1098765432", "nombre_completo": "Pasante Compensación", "cargo_id": "PAS-COMP", "correo": "pasante.compensacion@lasante.com.co", "sede": "Sede Corporativa", "fecha_ingreso": "2026-01-15"},

        # Operativo (Múltiples ocupantes por turno de planta)
        {"documento": "79111222", "nombre_completo": "Pedro José Cuervo", "cargo_id": "OPER-GRAN", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2019-11-04"},
        {"documento": "79333444", "nombre_completo": "Álvaro Javier Montaña", "cargo_id": "OPER-GRAN", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2021-02-15"},
        {"documento": "80222333", "nombre_completo": "Wilson Giovanny Acosta", "cargo_id": "OPER-GRAN", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2023-07-20"},
        {"documento": "52111222", "nombre_completo": "Yolanda Esperanza Ramos", "cargo_id": "OPER-BLIS", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2018-05-10"},
        {"documento": "52333444", "nombre_completo": "Gloria Inés Bohórquez", "cargo_id": "OPER-BLIS", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2020-09-01"},
        {"documento": "1017889900", "nombre_completo": "Jefferson Yesid Parra", "cargo_id": "OPER-BLIS", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2022-11-14"},
        {"documento": "1028776655", "nombre_completo": "Luz Marina Peñuela", "cargo_id": "OPER-BLIS", "correo": None, "sede": "Planta Bogotá", "fecha_ingreso": "2024-04-01"}
    ]

    for col in colaboradores:
        guardar_colaborador(col, es_nuevo=True)

    # 3. Guardar Descripciones de Cargo estructuradas muestra
    desc_th = {
        "cargo_id": "COORD-COMP",
        "version_doc": "v2.0",
        "mision": "Diseñar, modelar y administrar la arquitectura de cargos, equidad interna, bandas salariales, organigramas interactivos y esquemas de beneficios de Laboratorios La Santé, asegurando competitividad en el mercado farmacéutico y consistencia organizacional.",
        "responsabilidades": "- Mantener y actualizar la estructura organizativa de cargos y organigramas corporativos.\n- Coordinar la valoración y descriptivos de cargo bajo criterios técnicos.\n- Modelar impactos financieros de ajustes salariales y aumentos por mérito.\n- Diseñar y custodiar la información para auditorías de calidad (GMP/ISO) respecto a idoneidad de cargos.",
        "formacion_academica": "Profesional en Ingeniería Industrial, Administración de Empresas o Economía. Especialización deseable en Compensación o Gestión del Talento.",
        "experiencia": "Mínimo 4 años de experiencia en áreas de compensación y desarrollo organizacional, preferiblemente en industria farmacéutica o manufactura.",
        "competencias_tecnicas": "Metodología de Valoración de Cargos, Análisis Salarial, Excel Avanzado / Power BI, Legislación Laboral Colombiana.",
        "competencias_organizacionales": "Pensamiento Analítico, Confidencialidad y Ética, Orientación a la Calidad, Comunicación Asertiva.",
        "indicadores_gestion": "Índice de Equidad Interna (Compa-Ratio), Tiempo de actualización de organigramas y descriptivos (< 5 días), Tasa de retención en cargos clave.",
        "autor": "Talento Humano La Santé"
    }
    guardar_descripcion_cargo(desc_th)

    # 4. Solicitud y Aprobación Inicial de Muestra
    sol_id = 1
    conn = get_connection()
    c = conn.cursor()
    c.execute("""
        INSERT INTO aprobaciones (
            id, version, area_alcance, solicitado_por, estado, fecha_solicitud, comentarios_cambios
        ) VALUES (1, 'v1.0', 'Estructura General La Santé', 'Talento Humano y Compensación', 'En Revisión', '2026-10-01 08:30:00', 'Actualización semestral de líneas de reporte y creación del área de validación.')
    """)
    conn.commit()
    conn.close()
    firmar_y_aprobar_version(
        aprobacion_id=1,
        aprobado_por="Carlos Alberto Restrepo Gómez",
        cargo_aprobador="Dirección General"
    )

if __name__ == "__main__":
    cargar_datos_demo(forzar_recarga=True)
    print("Base de datos y datos demo de La Santé cargados exitosamente.")
