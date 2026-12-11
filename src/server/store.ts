import crypto from 'node:crypto';
import type {
  Antiguedad,
  Aprobacion,
  Cargo,
  Colaborador,
  DescripcionCargo,
  ExternalAttachment,
  TreeNode,
} from '../shared/constants.ts';

interface StoredAttachment extends ExternalAttachment {
  buffer: Buffer;
}

const cargosMap = new Map<string, Cargo>();
const colaboradoresMap = new Map<string, Colaborador>();
const aprobacionesList: Aprobacion[] = [];
const descripcionesList: DescripcionCargo[] = [];
const attachmentsList: StoredAttachment[] = [];

let nextColabId = 1;
let nextAprobId = 1;
let nextDescId = 1;
let nextAttachmentId = 1;
let initialized = false;

function formatNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function calcularAntiguedad(fechaIngresoStr: string): Antiguedad {
  try {
    const parts = fechaIngresoStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return { anios: 0, meses: 0, dias_totales: 0, texto: 'N/D' };
    }
    const fIngreso = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const now = new Date();
    const hoy = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const diasTotales = Math.max(0, Math.floor((hoy.getTime() - fIngreso.getTime()) / 86400000));
    const anios = Math.floor(diasTotales / 365);
    const meses = Math.floor((diasTotales % 365) / 30);

    let texto = anios > 0 ? `${anios} a` : '';
    if (meses > 0) {
      texto += texto ? ` ${meses} m` : `${meses} m`;
    }
    if (!texto) {
      texto = 'Reciente';
    }
    return {
      anios,
      meses,
      dias_totales: diasTotales,
      texto: texto.trim(),
    };
  } catch {
    return { anios: 0, meses: 0, dias_totales: 0, texto: 'N/D' };
  }
}

export function clearAllData(): void {
  cargosMap.clear();
  colaboradoresMap.clear();
  aprobacionesList.length = 0;
  descripcionesList.length = 0;
  attachmentsList.length = 0;
  nextColabId = 1;
  nextAprobId = 1;
  nextDescId = 1;
  nextAttachmentId = 1;
}

export function guardarCargo(
  datos: Partial<Cargo> & { id: string; nombre_cargo: string; area: string; nivel_ls: string },
  esNuevo = true
): Cargo {
  const ahora = formatNow();
  const id = datos.id.trim();
  const existing = cargosMap.get(id);

  if (!esNuevo && existing) {
    const updated: Cargo = {
      ...existing,
      nombre_cargo: datos.nombre_cargo.trim(),
      area: datos.area.trim(),
      departamento: (datos.departamento ?? existing.departamento ?? '').trim(),
      reporta_a: datos.reporta_a ? datos.reporta_a.trim() : null,
      nivel_ls: datos.nivel_ls,
      mision: datos.mision ?? existing.mision ?? '',
      requisitos_educacion: datos.requisitos_educacion ?? existing.requisitos_educacion ?? '',
      experiencia_minima: datos.experiencia_minima ?? existing.experiencia_minima ?? '',
      competencias_clave: datos.competencias_clave ?? existing.competencias_clave ?? '',
      fecha_actualizacion: ahora,
    };
    cargosMap.set(id, updated);
    return updated;
  }

  const record: Cargo = {
    id,
    nombre_cargo: datos.nombre_cargo.trim(),
    area: datos.area.trim(),
    departamento: (datos.departamento ?? '').trim(),
    reporta_a: datos.reporta_a ? datos.reporta_a.trim() : null,
    nivel_ls: datos.nivel_ls,
    mision: datos.mision ?? existing?.mision ?? '',
    requisitos_educacion: datos.requisitos_educacion ?? existing?.requisitos_educacion ?? '',
    experiencia_minima: datos.experiencia_minima ?? existing?.experiencia_minima ?? '',
    competencias_clave: datos.competencias_clave ?? existing?.competencias_clave ?? '',
    archivo_descripcion: datos.archivo_descripcion ?? existing?.archivo_descripcion ?? null,
    fecha_creacion: existing?.fecha_creacion ?? ahora,
    fecha_actualizacion: ahora,
  };
  cargosMap.set(id, record);
  return record;
}

export function eliminarCargo(cargoId: string): boolean {
  const existing = cargosMap.get(cargoId);
  if (!existing) return false;
  const nuevoPadre = existing.reporta_a ?? null;

  for (const [cid, cargo] of cargosMap.entries()) {
    if (cargo.reporta_a === cargoId) {
      cargosMap.set(cid, { ...cargo, reporta_a: nuevoPadre });
    }
  }
  for (const [doc, colab] of colaboradoresMap.entries()) {
    if (colab.cargo_id === cargoId) {
      colaboradoresMap.delete(doc);
    }
  }
  cargosMap.delete(cargoId);
  return true;
}

export function guardarColaborador(
  datos: Partial<Colaborador> & { documento: string; nombre_completo: string; cargo_id: string; fecha_ingreso: string },
  esNuevo = true
): Colaborador {
  const doc = String(datos.documento).trim();
  const existing = colaboradoresMap.get(doc);
  const correo = (datos.correo ?? '').trim();
  const sede = (datos.sede ?? 'Planta Bogotá').trim() || 'Planta Bogotá';
  const estado = (datos.estado ?? 'Activo').trim() || 'Activo';

  if (!esNuevo && existing) {
    const updated: Colaborador = {
      ...existing,
      nombre_completo: datos.nombre_completo.trim(),
      cargo_id: datos.cargo_id.trim(),
      correo,
      sede,
      fecha_ingreso: datos.fecha_ingreso,
      estado,
    };
    colaboradoresMap.set(doc, updated);
    return updated;
  }

  const record: Colaborador = {
    id: existing?.id ?? nextColabId++,
    documento: doc,
    nombre_completo: datos.nombre_completo.trim(),
    cargo_id: datos.cargo_id.trim(),
    correo,
    sede,
    fecha_ingreso: datos.fecha_ingreso,
    estado,
  };
  colaboradoresMap.set(doc, record);
  return record;
}

export function eliminarColaborador(documento: string): boolean {
  return colaboradoresMap.delete(String(documento).trim());
}

export function getTodosLosCargos(filtroArea?: string, filtroNivel?: string): Cargo[] {
  const activeColabs = Array.from(colaboradoresMap.values()).filter((c) => c.estado === 'Activo');
  const countByCargo = new Map<string, number>();
  for (const col of activeColabs) {
    countByCargo.set(col.cargo_id, (countByCargo.get(col.cargo_id) ?? 0) + 1);
  }

  let rows = Array.from(cargosMap.values());
  if (filtroArea && filtroArea !== 'Todas') {
    rows = rows.filter((c) => c.area === filtroArea);
  }
  if (filtroNivel && filtroNivel !== 'Todos') {
    rows = rows.filter((c) => c.nivel_ls === filtroNivel);
  }

  return rows
    .map((c) => {
      const superior = c.reporta_a ? cargosMap.get(c.reporta_a) : undefined;
      return {
        ...c,
        total_ocupantes: countByCargo.get(c.id) ?? 0,
        nombre_cargo_superior: superior ? superior.nombre_cargo : null,
      };
    })
    .sort((a, b) => {
      const n = a.nivel_ls.localeCompare(b.nivel_ls, 'es');
      return n !== 0 ? n : a.nombre_cargo.localeCompare(b.nombre_cargo, 'es');
    });
}

export function getCargoPorId(cargoId: string): Cargo | null {
  const cargo = cargosMap.get(cargoId);
  if (!cargo) return null;

  const superior = cargo.reporta_a ? cargosMap.get(cargo.reporta_a) : undefined;
  const ocupantes = Array.from(colaboradoresMap.values())
    .filter((col) => col.cargo_id === cargoId && col.estado === 'Activo')
    .sort((a, b) => a.fecha_ingreso.localeCompare(b.fecha_ingreso))
    .map((col) => ({
      ...col,
      antiguedad: calcularAntiguedad(col.fecha_ingreso),
    }));

  return {
    ...cargo,
    nombre_cargo_superior: superior ? superior.nombre_cargo : null,
    ocupantes,
    total_ocupantes: ocupantes.length,
  };
}

export function getAreas(): string[] {
  const set = new Set<string>();
  for (const c of cargosMap.values()) {
    if (c.area) set.add(c.area);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
}

export function getArbolJerarquico(raizId?: string | null): TreeNode[] {
  const todos = getTodosLosCargos();
  const colabsByCargo = new Map<string, Colaborador[]>();

  for (const col of colaboradoresMap.values()) {
    if (col.estado !== 'Activo') continue;
    const enriched: Colaborador = {
      ...col,
      antiguedad: calcularAntiguedad(col.fecha_ingreso),
    };
    const arr = colabsByCargo.get(col.cargo_id) ?? [];
    arr.push(enriched);
    colabsByCargo.set(col.cargo_id, arr);
  }

  const nodos = new Map<string, TreeNode>();
  for (const c of todos) {
    const ocupantes = colabsByCargo.get(c.id) ?? [];
    nodos.set(c.id, {
      id: c.id,
      name: c.nombre_cargo,
      area: c.area,
      nivel_ls: c.nivel_ls,
      reporta_a: c.reporta_a,
      mision: c.mision,
      requisitos_educacion: c.requisitos_educacion,
      experiencia_minima: c.experiencia_minima,
      competencias_clave: c.competencias_clave,
      total_ocupantes: ocupantes.length,
      ocupantes,
      children: [],
    });
  }

  const raices: TreeNode[] = [];
  for (const [cid, node] of nodos.entries()) {
    const parentId = node.reporta_a;
    if (parentId && nodos.has(parentId) && parentId !== cid) {
      nodos.get(parentId)!.children.push(node);
    } else {
      raices.push(node);
    }
  }

  if (raizId && nodos.has(raizId)) {
    return [nodos.get(raizId)!];
  }
  return raices;
}

export function getColaboradores(filtroArea?: string, busqueda?: string): Colaborador[] {
  const results: Colaborador[] = [];
  const term = (busqueda ?? '').toLowerCase().trim();

  for (const col of colaboradoresMap.values()) {
    if (col.estado !== 'Activo') continue;
    const cargo = cargosMap.get(col.cargo_id);
    if (!cargo) continue;
    if (filtroArea && filtroArea !== 'Todas' && cargo.area !== filtroArea) continue;
    if (term) {
      const matchName = col.nombre_completo.toLowerCase().includes(term);
      const matchDoc = col.documento.toLowerCase().includes(term);
      const matchCargo = cargo.nombre_cargo.toLowerCase().includes(term);
      if (!matchName && !matchDoc && !matchCargo) continue;
    }
    results.push({
      ...col,
      nombre_cargo: cargo.nombre_cargo,
      area: cargo.area,
      nivel_ls: cargo.nivel_ls,
      antiguedad: calcularAntiguedad(col.fecha_ingreso),
    });
  }

  return results.sort((a, b) => {
    const areaCmp = (a.area ?? '').localeCompare(b.area ?? '', 'es');
    return areaCmp !== 0 ? areaCmp : a.nombre_completo.localeCompare(b.nombre_completo, 'es');
  });
}

export function crearSolicitudAprobacion(
  version: string,
  areaAlcance: string,
  solicitadoPor: string,
  comentarios: string
): Aprobacion {
  const ahora = formatNow();
  const solicitud: Aprobacion = {
    id: nextAprobId++,
    version,
    area_alcance: areaAlcance,
    solicitado_por: solicitadoPor,
    aprobado_por: null,
    cargo_aprobador: null,
    estado: 'En Revisión',
    fecha_solicitud: ahora,
    fecha_aprobacion: null,
    hash_verificacion: null,
    comentarios_cambios: comentarios,
    has_pdf: false,
  };
  aprobacionesList.push(solicitud);
  return solicitud;
}

export function firmarYAprobarVersion(
  aprobacionId: number,
  aprobadoPor: string,
  cargoAprobador: string,
  hasPdf = true
): Aprobacion | null {
  const item = aprobacionesList.find((a) => a.id === aprobacionId);
  if (!item) return null;
  const ahora = formatNow();
  const selloRaw = `LA_SANTE|${aprobacionId}|${aprobadoPor}|${cargoAprobador}|${ahora}`;
  const hashVerificacion = crypto.createHash('sha256').update(selloRaw, 'utf8').digest('hex').toUpperCase();

  item.aprobado_por = aprobadoPor;
  item.cargo_aprobador = cargoAprobador;
  item.estado = 'Aprobado Oficial';
  item.fecha_aprobacion = ahora;
  item.hash_verificacion = hashVerificacion;
  item.has_pdf = hasPdf;
  return item;
}

export function getHistorialAprobaciones(): Aprobacion[] {
  return [...aprobacionesList].sort((a, b) => b.id - a.id);
}

export function getAprobacionById(id: number): Aprobacion | null {
  return aprobacionesList.find((a) => a.id === id) ?? null;
}

export function guardarDescripcionCargo(datos: DescripcionCargo): DescripcionCargo {
  const ahora = formatNow();
  const record: DescripcionCargo = {
    id: nextDescId++,
    cargo_id: datos.cargo_id,
    version_doc: datos.version_doc || 'v1.0',
    mision: datos.mision || '',
    responsabilidades: datos.responsabilidades || '',
    formacion_academica: datos.formacion_academica || '',
    experiencia: datos.experiencia || '',
    competencias_tecnicas: datos.competencias_tecnicas || '',
    competencias_organizacionales: datos.competencias_organizacionales || '',
    indicadores_gestion: datos.indicadores_gestion || '',
    autor: datos.autor || 'Talento Humano La Santé',
    fecha_actualizacion: ahora,
  };
  descripcionesList.push(record);
  return record;
}

export function getDescripcionCargo(cargoId: string): DescripcionCargo | null {
  for (let i = descripcionesList.length - 1; i >= 0; i--) {
    if (descripcionesList[i].cargo_id === cargoId) {
      return descripcionesList[i];
    }
  }
  return null;
}

export function saveExternalAttachment(
  cargoId: string,
  filename: string,
  mimetype: string,
  buffer: Buffer
): ExternalAttachment {
  const item: StoredAttachment = {
    id: nextAttachmentId++,
    cargo_id: cargoId,
    filename,
    mimetype,
    size: buffer.length,
    uploaded_at: formatNow(),
    buffer,
  };
  attachmentsList.push(item);
  return {
    id: item.id,
    cargo_id: item.cargo_id,
    filename: item.filename,
    mimetype: item.mimetype,
    size: item.size,
    uploaded_at: item.uploaded_at,
  };
}

export function getExternalAttachments(cargoId?: string): ExternalAttachment[] {
  return attachmentsList
    .filter((a) => !cargoId || a.cargo_id === cargoId)
    .map(({ buffer: _b, ...meta }) => meta)
    .sort((a, b) => b.id - a.id);
}

export function getExternalAttachmentById(id: number): StoredAttachment | null {
  return attachmentsList.find((a) => a.id === id) ?? null;
}

export function generarDescripcionMotorInterno(
  nombreCargo: string,
  nivelLs: string,
  area: string,
  notasClave: string
): Omit<DescripcionCargo, 'cargo_id' | 'version_doc' | 'autor'> {
  const expMap: Record<string, string> = {
    'Comite Ejecutivo':
      'Mínimo 10 a 12 años de trayectoria profesional, con al menos 6 años en cargos de alta dirección en la industria farmacéutica o afines.',
    'Grupo Gerencial':
      'Mínimo 6 a 8 años de experiencia profesional, con al menos 3 años liderando equipos y procesos gerenciales en el sector farmacéutico.',
    'Coordinador/Supervisor':
      'Mínimo 3 a 5 años de experiencia técnica comprobable en el área, con experiencia en coordinación de personal y turnos.',
    Especialista: 'Mínimo 3 a 4 años de experiencia específica y dominio técnico avanzado en la disciplina.',
    Ventas:
      'Mínimo 2 a 3 años de experiencia en ventas de medicamentos, visita médica o comercialización farmacéutica en cadenas y distribuidores.',
    Administrativo: 'Mínimo 1 a 2 años de experiencia en soporte administrativo, archivo técnico o gestión documental.',
    Operativo:
      'Mínimo 1 año de experiencia en plantas de manufactura farmacéutica, cosmética o de alimentos, bajo normas BPM.',
  };

  const eduMap: Record<string, string> = {
    'Comite Ejecutivo':
      'Profesional en Química Farmacéutica, Ingeniería, Administración o Medicina con Posgrado (Maestría/MBA deseable).',
    'Grupo Gerencial': 'Profesional universitario en el área afín con Especialización o Posgrado culminado.',
    'Coordinador/Supervisor':
      'Profesional graduado en Química Farmacéutica, Ingeniería o carreras administrativas/técnicas afines.',
    Especialista: 'Profesional universitario en Química, Farmacia, Ingeniería o afines con formación especializada.',
    Ventas: 'Profesional o Tecnólogo en Visita Médica, Mercadeo, Administración o áreas biomédicas.',
    Administrativo: 'Tecnólogo o Profesional en Administración, Contabilidad, Talento Humano o carreras afines.',
    Operativo: 'Bachiller Académico o Técnico / Tecnólogo en Procesos Industriales o Manufactura.',
  };

  const compTecMap: Record<string, string> = {
    'Técnica y Aseguramiento de Calidad':
      'Buenas Prácticas de Manufactura (BPM/GMP), Farmacopeas (USP, BP, Ph. Eur.), Calificación de Equipos, Protocolos de Validación, Manejo de Auditorías INVIMA.',
    'Operaciones y Manufactura':
      'BPM Farmacéuticas, Despeje de Líneas, Diligenciamiento de Batch Records, 5S, Seguridad y Salud en el Trabajo (SST), Rendimiento Productivo.',
    'Comercial y Mercadeo':
      'Técnicas de Negociación Farmacéutica, Manejo de Auditorías de Mercado (Close-Up / IMS), Planificación de Fichas de Visita Médica, CRM.',
    'Talento Humano y Organización':
      'Valoración de Cargos, Legislación Laboral, Estructura Salarial, Indicadores de Gestión Humana, Clima y Cultura.',
    Default:
      'Normatividad Farmacéutica Aplicable, Gestión por Procesos, Manejo de Herramientas Ofimáticas Avanzadas.',
  };

  const compOrg =
    'Rigor y Compromiso con la Calidad, Ética e Integridad Farmacéutica, Orientación al Resultado, Trabajo Colaborativo, Adaptabilidad y Agilidad.';

  let mision = `Liderar y ejecutar los procesos correspondientes a ${nombreCargo} dentro del área de ${area}, garantizando el cumplimiento de los estándares de calidad de Laboratorios La Santé, la normativa sanitaria vigente y los objetivos estratégicos de la compañía.`;
  if (notasClave && notasClave.trim()) {
    mision += ` Enfocado específicamente en: ${notasClave.trim()}.`;
  }

  const respList = [
    `Garantizar la ejecución oportuna y conforme a normas de calidad (BPM) de las actividades asociadas al rol de ${nombreCargo}.`,
    'Cumplir y hacer cumplir las políticas de calidad, seguridad industrial y procedimientos operativos estándar (POE) de Laboratorios La Santé.',
    'Documentar, revisar y custodiar oportunamente los registros técnicos, reportes y evidencias requeridas para auditorías internas y regulatorias (INVIMA).',
    'Colaborar activamente con las áreas interdisciplinarias para optimizar tiempos de respuesta y asegurar la continuidad operativa.',
    'Proponer iniciativas de mejora continua, optimización de recursos y reducción de reprocesos o desviaciones de calidad.',
  ];

  if (nivelLs === 'Comite Ejecutivo' || nivelLs === 'Grupo Gerencial') {
    respList.unshift(
      `Definir directrices y planes de acción estratégicos para el cumplimiento de objetivos del área de ${area}.`,
      'Administrar eficientemente el presupuesto asignado y los recursos técnicos y humanos bajo su cargo.'
    );
  } else if (nivelLs === 'Coordinador/Supervisor') {
    respList.unshift(
      'Supervisar directamente al personal asignado, garantizando la distribución equitativa de cargas y cumplimiento de turnos.'
    );
  } else if (nivelLs === 'Ventas') {
    respList.unshift(
      'Cumplir con el presupuesto mensual y anual de ventas asignado para su zona o portafolio.',
      'Efectuar visitas médicas y comerciales manteniendo la cobertura y frecuencia del panel objetivo.'
    );
  }

  return {
    mision,
    responsabilidades: respList.map((r) => `- ${r}`).join('\n'),
    formacion_academica: eduMap[nivelLs] ?? eduMap['Especialista'],
    experiencia: expMap[nivelLs] ?? expMap['Especialista'],
    competencias_tecnicas: compTecMap[area] ?? compTecMap['Default'],
    competencias_organizacionales: compOrg,
    indicadores_gestion:
      'Cumplimiento del plan de trabajo mensual (%), Adherencia a normas BPM (100%), Cero hallazgos críticos en auditorías de calidad.',
  };
}

export function cargarDatosDemo(forzarRecarga = false): void {
  if (initialized && !forzarRecarga) return;
  if (forzarRecarga) {
    clearAllData();
  }

  const cargosSeed: Array<Partial<Cargo> & { id: string; nombre_cargo: string; area: string; nivel_ls: string }> = [
    {
      id: 'DIR-GEN',
      nombre_cargo: 'Dirección General',
      area: 'Presidencia & Dirección General',
      departamento: 'Dirección General',
      reporta_a: null,
      nivel_ls: 'Comite Ejecutivo',
      mision:
        'Definir la estrategia corporativa, velar por la rentabilidad y el cumplimiento regulatorio global de Laboratorios La Santé.',
      requisitos_educacion:
        'Profesional en Administración, Ingeniería o Química Farmacéutica con Maestría (MBA o afín).',
      experiencia_minima: 'Más de 12 años en dirección general en la industria farmacéutica.',
      competencias_clave: 'Visión Estratégica, Liderazgo Transformacional, Negociación de Alto Nivel.',
    },
    {
      id: 'DIR-TEC-CAL',
      nombre_cargo: 'Dirección Técnica y Calidad',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Dirección Técnica',
      reporta_a: 'DIR-GEN',
      nivel_ls: 'Comite Ejecutivo',
      mision:
        'Garantizar el cumplimiento estricto de las Buenas Prácticas de Manufactura (BPM/GMP) y los estándares de calidad ante entidades regulatorias (INVIMA, FDA, etc.).',
      requisitos_educacion:
        'Químico Farmacéutico graduado con posgrado en Garantía de Calidad o Gerencia Farmacéutica.',
      experiencia_minima: '10 años en áreas técnicas y aseguramiento de calidad farmacéutica.',
      competencias_clave: 'Rigor Técnico, Aseguramiento de Calidad, Gestión de Riesgos, Liderazgo.',
    },
    {
      id: 'DIR-IND-PROD',
      nombre_cargo: 'Dirección Industrial y Operaciones',
      area: 'Operaciones y Manufactura',
      departamento: 'Dirección Industrial',
      reporta_a: 'DIR-GEN',
      nivel_ls: 'Comite Ejecutivo',
      mision:
        'Dirigir los procesos de manufactura, mantenimiento, compras productivas y cadena de suministro de productos farmacéuticos.',
      requisitos_educacion: 'Ingeniero Químico, Industrial o Químico Farmacéutico con posgrado en Operaciones.',
      experiencia_minima: '10 años liderando plantas de producción farmacéutica.',
      competencias_clave: 'Excelencia Operacional, Lean Manufacturing, Gestión de Costos, Liderazgo.',
    },
    {
      id: 'DIR-COM',
      nombre_cargo: 'Dirección Comercial y Mercadeo',
      area: 'Comercial y Mercadeo',
      departamento: 'Dirección Comercial',
      reporta_a: 'DIR-GEN',
      nivel_ls: 'Comite Ejecutivo',
      mision:
        'Liderar la estrategia comercial, posicionamiento de marcas y cumplimiento de presupuestos de ventas en canales éticos y OTC.',
      requisitos_educacion:
        'Profesional en Mercadeo, Administración o carreras de la salud con posgrado en Dirección Comercial.',
      experiencia_minima: '10 años en ventas y mercadeo en laboratorios farmacéuticos.',
      competencias_clave: 'Orientación a Resultados, Estrategia Comercial, Liderazgo de Equipos de Venta.',
    },
    {
      id: 'DIR-TH',
      nombre_cargo: 'Dirección de Talento Humano',
      area: 'Talento Humano y Organización',
      departamento: 'Dirección de Talento Humano',
      reporta_a: 'DIR-GEN',
      nivel_ls: 'Comite Ejecutivo',
      mision:
        'Liderar la estrategia de capital humano, cultura, clima, compensación y desarrollo organizacional para el crecimiento de La Santé.',
      requisitos_educacion:
        'Profesional en Psicología, Administración o Ingeniería con especialización en Gestión Humana.',
      experiencia_minima: '8 años liderando áreas de Talento Humano.',
      competencias_clave: 'Desarrollo Organizacional, Gestión del Cambio, Negociación, Empatía Estratégica.',
    },
    {
      id: 'GER-GAR-CAL',
      nombre_cargo: 'Gerencia de Garantía de Calidad',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Garantía de Calidad',
      reporta_a: 'DIR-TEC-CAL',
      nivel_ls: 'Grupo Gerencial',
      mision: 'Administrar el sistema de gestión de calidad, auditorías internas y validación de procesos farmacéuticos.',
      requisitos_educacion: 'Químico Farmacéutico con especialización en Calidad.',
      experiencia_minima: '6 años en sistemas de calidad farmacéuticos.',
      competencias_clave: 'Auditorías BPM, Control Estadístico, Toma de Decisiones, Trabajo en Equipo.',
    },
    {
      id: 'GER-REG',
      nombre_cargo: 'Gerencia de Asuntos Regulatorios',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Asuntos Regulatorios',
      reporta_a: 'DIR-TEC-CAL',
      nivel_ls: 'Grupo Gerencial',
      mision:
        'Gestionar la obtención, renovación y modificaciones de registros sanitarios de medicamentos ante el INVIMA y autoridades sanitarias.',
      requisitos_educacion: 'Químico Farmacéutico con posgrado en Derecho Farmacéutico o Asuntos Regulatorios.',
      experiencia_minima: '6 años en registros sanitarios.',
      competencias_clave: 'Normatividad Farmacéutica, Negociación Regulatoria, Gestión Documental.',
    },
    {
      id: 'GER-PROD',
      nombre_cargo: 'Gerencia de Planta y Producción',
      area: 'Operaciones y Manufactura',
      departamento: 'Producción',
      reporta_a: 'DIR-IND-PROD',
      nivel_ls: 'Grupo Gerencial',
      mision:
        'Coordinar la fabricación de formas farmacéuticas sólidas, líquidas y estériles cumpliendo el plan maestro de producción.',
      requisitos_educacion: 'Químico Farmacéutico o Ingeniero Químico.',
      experiencia_minima: '7 años en jefatura o gerencia de planta farmacéutica.',
      competencias_clave: 'Planificación de Producción, Seguridad Industrial, BPM, Liderazgo.',
    },
    {
      id: 'GER-NAL-VENT',
      nombre_cargo: 'Gerencia Nacional de Ventas',
      area: 'Comercial y Mercadeo',
      departamento: 'Ventas',
      reporta_a: 'DIR-COM',
      nivel_ls: 'Grupo Gerencial',
      mision:
        'Alcanzar los objetivos de colocación de productos, gestión de fuerza de ventas nacional y negociación con distribuidores y cadenas.',
      requisitos_educacion: 'Profesional en Administración, Mercadeo o afines con especialización comercial.',
      experiencia_minima: '7 años en gerencia de ventas farmacéuticas.',
      competencias_clave: 'Manejo de Cuentas Clave, Liderazgo de Fuerza de Ventas, Análisis de Mercados.',
    },
    {
      id: 'GER-TH',
      nombre_cargo: 'Gerencia de Talento Humano',
      area: 'Talento Humano y Organización',
      departamento: 'Gestión del Talento',
      reporta_a: 'DIR-TH',
      nivel_ls: 'Grupo Gerencial',
      mision:
        'Ejecutar los subsistemas de atracción, compensación, nómina, capacitación y bienestar del personal de La Santé.',
      requisitos_educacion: 'Profesional en Psicología, Administración o Ingeniería Industrial.',
      experiencia_minima: '5 años en gerencia de RRHH.',
      competencias_clave: 'Compensación Estratégica, Clima Organizacional, Legislación Laboral.',
    },
    {
      id: 'COORD-VAL',
      nombre_cargo: 'Coordinación de Validaciones',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Garantía de Calidad',
      reporta_a: 'GER-GAR-CAL',
      nivel_ls: 'Coordinador/Supervisor',
      mision:
        'Coordinar y ejecutar protocolos de calificación de equipos, sistemas críticos y validación de procesos de manufactura y limpieza.',
      requisitos_educacion: 'Químico Farmacéutico o Ingeniero Químico.',
      experiencia_minima: '4 años en validaciones farmacéuticas.',
      competencias_clave: 'Protocolos de Calificación, Redacción Técnica, Pensamiento Analítico.',
    },
    {
      id: 'SUPERV-SOL',
      nombre_cargo: 'Supervisión de Formas Sólidas',
      area: 'Operaciones y Manufactura',
      departamento: 'Producción',
      reporta_a: 'GER-PROD',
      nivel_ls: 'Coordinador/Supervisor',
      mision:
        'Supervisar las líneas de granulación, compresión, recubrimiento y acondicionado primario garantizando el cumplimiento de órdenes de producción.',
      requisitos_educacion: 'Químico Farmacéutico o Tecnólogo Químico Industrial.',
      experiencia_minima: '3 años en supervisión de producción farmacéutica.',
      competencias_clave: 'Manejo de Personal en Turnos, BPM, Productividad en Planta.',
    },
    {
      id: 'SUP-VENT-BOG',
      nombre_cargo: 'Supervisión Regional de Ventas Bogotá',
      area: 'Comercial y Mercadeo',
      departamento: 'Ventas',
      reporta_a: 'GER-NAL-VENT',
      nivel_ls: 'Coordinador/Supervisor',
      mision:
        'Supervisar y acompañar al equipo de representantes médicos y asesores en terreno para el logro de cuotas en Bogotá y Cundinamarca.',
      requisitos_educacion: 'Profesional en Mercadeo, Administración o afines.',
      experiencia_minima: '4 años en ventas médicas y supervisión.',
      competencias_clave: 'Coaching Comercial, Manejo de KPI de Visita Médica, Orientación al Cliente.',
    },
    {
      id: 'COORD-COMP',
      nombre_cargo: 'Coordinación de Compensación y Estructura',
      area: 'Talento Humano y Organización',
      departamento: 'Gestión del Talento',
      reporta_a: 'GER-TH',
      nivel_ls: 'Coordinador/Supervisor',
      mision:
        'Administrar la escala salarial, bandas, organigramas, descripciones de cargo, equidad interna y beneficios de La Santé.',
      requisitos_educacion: 'Profesional en Ingeniería Industrial, Economía o Administración.',
      experiencia_minima: '4 años en compensación, nómina y desarrollo organizacional.',
      competencias_clave: 'Analítica Salarial, Valoración de Cargos, Metodología Hay/Mercer, Excel Avanzado.',
    },
    {
      id: 'ESP-VAL',
      nombre_cargo: 'Especialista en Validación de Procesos',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Garantía de Calidad',
      reporta_a: 'COORD-VAL',
      nivel_ls: 'Especialista',
      mision:
        'Diseñar y ejecutar pruebas de validación de procesos productivos, limpieza y sistemas de agua para uso farmacéutico.',
      requisitos_educacion: 'Químico Farmacéutico.',
      experiencia_minima: '3 años en validación farmacéutica.',
      competencias_clave: 'Metrología, Análisis de Datos Fisicoquímicos, Redacción de Informes.',
    },
    {
      id: 'ANAL-CAL',
      nombre_cargo: 'Analista Fisicoquímico de Calidad',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Control de Calidad',
      reporta_a: 'COORD-VAL',
      nivel_ls: 'Especialista',
      mision:
        'Realizar análisis fisicoquímicos a materias primas, producto en proceso y producto terminado utilizando HPLC, UV y disolución.',
      requisitos_educacion: 'Químico o Químico Farmacéutico.',
      experiencia_minima: '2 años en laboratorio de control de calidad farmacéutico.',
      competencias_clave: 'Manejo de HPLC, Farmacopeas (USP/BP), Buenas Prácticas de Laboratorio (BPL).',
    },
    {
      id: 'ESP-REG',
      nombre_cargo: 'Especialista de Registros Sanitarios',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Asuntos Regulatorios',
      reporta_a: 'GER-REG',
      nivel_ls: 'Especialista',
      mision:
        'Estructurar y radicar expedientes técnicos de medicamentos de síntesis química y fitoterapéuticos ante el INVIMA.',
      requisitos_educacion: 'Químico Farmacéutico.',
      experiencia_minima: '3 años en preparación de expedientes CTD ante INVIMA.',
      competencias_clave: 'Formato CTD, Farmacovigilancia, Normativa Decreto 677 y afines.',
    },
    {
      id: 'ESP-COMP',
      nombre_cargo: 'Especialista en Compensación y Beneficios',
      area: 'Talento Humano y Organización',
      departamento: 'Gestión del Talento',
      reporta_a: 'COORD-COMP',
      nivel_ls: 'Especialista',
      mision:
        'Analizar encuestas salariales del sector farmacéutico, diseñar planes de incentivos y costear estructuras de cargos.',
      requisitos_educacion: 'Ingeniero Industrial, Economista o Administrador con énfasis en compensación.',
      experiencia_minima: '3 años en compensación y beneficios.',
      competencias_clave: 'Estudios Salariales, Modelación Financiera, Gestión de Bandas Salariales.',
    },
    {
      id: 'REP-MED',
      nombre_cargo: 'Representante de Ventas Médica',
      area: 'Comercial y Mercadeo',
      departamento: 'Ventas',
      reporta_a: 'SUP-VENT-BOG',
      nivel_ls: 'Ventas',
      mision:
        'Promocionar el portafolio de medicamentos éticos ante médicos especialistas y generales, generando prescripción y ventas.',
      requisitos_educacion: 'Profesional o Técnico en Visita Médica, Mercadeo o carreras afines.',
      experiencia_minima: '2 años en visita médica farmacéutica.',
      competencias_clave: 'Habilidades de Comunicación Médica, Negociación, Cumplimiento de Presupuestos.',
    },
    {
      id: 'REP-FAR',
      nombre_cargo: 'Asesor Comercial de Cadenas e Institucional',
      area: 'Comercial y Mercadeo',
      departamento: 'Ventas',
      reporta_a: 'SUP-VENT-BOG',
      nivel_ls: 'Ventas',
      mision:
        'Gestionar pedidos, rotación de producto y acuerdos comerciales en farmacias independientes y distribuidores.',
      requisitos_educacion: 'Tecnólogo en Mercadeo, Administración o afines.',
      experiencia_minima: '2 años en ventas de consumo masivo o farmacéutico.',
      competencias_clave: 'Servicio al Cliente, Cierre de Ventas, Merchandising Farmacéutico.',
    },
    {
      id: 'ANAL-TH',
      nombre_cargo: 'Asistente de Talento Humano y Nómina',
      area: 'Talento Humano y Organización',
      departamento: 'Gestión del Talento',
      reporta_a: 'COORD-COMP',
      nivel_ls: 'Administrativo',
      mision:
        'Apoyar la liquidación de novedades de nómina, archivo de hojas de vida, afiliaciones a seguridad social y certificados laborales.',
      requisitos_educacion: 'Tecnólogo o profesional junior en Gestión Humana o Contabilidad.',
      experiencia_minima: '1 año en procesos operativos de talento humano.',
      competencias_clave: 'Atención al Detalle, Servicio al Colaborador, Confidencialidad.',
    },
    {
      id: 'PAS-COMP',
      nombre_cargo: 'Pasante de Compensación y Desarrollo Organizacional',
      area: 'Talento Humano y Organización',
      departamento: 'Gestión del Talento',
      reporta_a: 'COORD-COMP',
      nivel_ls: 'Administrativo',
      mision:
        'Apoyar la actualización y digitalización de organigramas interactivos, descripciones de cargo y tableros de control de compensación.',
      requisitos_educacion:
        'Estudiante de últimos semestres de Ingeniería Industrial, Administración o Psicología Organizacional.',
      experiencia_minima: 'Práctica universitaria.',
      competencias_clave: 'Proactividad, Manejo de Herramientas Digitales, Capacidad de Aprendizaje.',
    },
    {
      id: 'OPER-GRAN',
      nombre_cargo: 'Operario de Granulación y Compresión',
      area: 'Operaciones y Manufactura',
      departamento: 'Producción',
      reporta_a: 'SUPERV-SOL',
      nivel_ls: 'Operativo',
      mision:
        'Operar equipos de mezclado, granulación y tableteadoras garantizando despejes de línea y pesajes según órdenes de fabricación.',
      requisitos_educacion: 'Bachiller Académico o Técnico en Procesos Industriales.',
      experiencia_minima: '1 año en planta de manufactura farmacéutica o de alimentos.',
      competencias_clave: 'BPM, Disciplina Operacional, Diligenciamiento de Batch Records.',
    },
    {
      id: 'OPER-BLIS',
      nombre_cargo: 'Operario de Acondicionamiento y Blister',
      area: 'Operaciones y Manufactura',
      departamento: 'Producción',
      reporta_a: 'SUPERV-SOL',
      nivel_ls: 'Operativo',
      mision:
        'Operar máquinas blisteras y estuchadoras, garantizando codificado de lote, fecha de vencimiento y empaque final de medicamentos.',
      requisitos_educacion: 'Bachiller Académico o Técnico.',
      experiencia_minima: '1 año en líneas de empaque farmacéutico.',
      competencias_clave: 'Inspección Visual, Concentración, Trabajo en Equipo.',
    },
  ];

  for (const c of cargosSeed) {
    guardarCargo(c, true);
  }

  const colabsSeed = [
    { documento: '80123456', nombre_completo: 'Carlos Alberto Restrepo Gómez', cargo_id: 'DIR-GEN', correo: 'carlos.restrepo@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2015-03-01' },
    { documento: '52896541', nombre_completo: 'Dra. María Jimena Valencia', cargo_id: 'DIR-TEC-CAL', correo: 'maria.valencia@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2018-07-15' },
    { documento: '79456123', nombre_completo: 'Ing. Fernando Morales Silva', cargo_id: 'DIR-IND-PROD', correo: 'fernando.morales@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2016-11-20' },
    { documento: '80789456', nombre_completo: 'Rodrigo Andrés Casas', cargo_id: 'DIR-COM', correo: 'rodrigo.casas@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2019-02-10' },
    { documento: '53147852', nombre_completo: 'Dra. Claudia Patricia Herrera', cargo_id: 'DIR-TH', correo: 'claudia.herrera@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2017-09-01' },
    { documento: '52987123', nombre_completo: 'Ana Lucía Cárdenas', cargo_id: 'GER-GAR-CAL', correo: 'ana.cardenas@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2020-04-12' },
    { documento: '53014789', nombre_completo: 'Diana Marcela Ospina', cargo_id: 'GER-REG', correo: 'diana.ospina@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2019-08-01' },
    { documento: '80321654', nombre_completo: 'Héctor Fabio Quintero', cargo_id: 'GER-PROD', correo: 'hector.quintero@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2017-05-15' },
    { documento: '79654987', nombre_completo: 'Guillermo Pardo Santos', cargo_id: 'GER-NAL-VENT', correo: 'guillermo.pardo@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2021-01-18' },
    { documento: '52654321', nombre_completo: 'Paola Andrea Mendoza', cargo_id: 'GER-TH', correo: 'paola.mendoza@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2020-06-01' },
    { documento: '1018456789', nombre_completo: 'Julián Esteban Rivera', cargo_id: 'COORD-VAL', correo: 'julian.rivera@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2021-09-01' },
    { documento: '79874521', nombre_completo: 'Jorge Eduardo Rincón', cargo_id: 'SUPERV-SOL', correo: 'jorge.rincon@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2018-10-15' },
    { documento: '80654123', nombre_completo: 'Mauricio Beltrán Gómez', cargo_id: 'SUP-VENT-BOG', correo: 'mauricio.beltran@lasante.com.co', sede: 'Bogotá', fecha_ingreso: '2022-03-01' },
    { documento: '1020789456', nombre_completo: 'Camila Sofía Vargas', cargo_id: 'COORD-COMP', correo: 'camila.vargas@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2021-11-15' },
    { documento: '1032456781', nombre_completo: 'Andrés Felipe Castro', cargo_id: 'ESP-VAL', correo: 'andres.castro@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2023-02-01' },
    { documento: '1019876543', nombre_completo: 'Laura Viviana Romero', cargo_id: 'ANAL-CAL', correo: 'laura.romero@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2022-08-16' },
    { documento: '1022334455', nombre_completo: 'Nicolás David Prieto', cargo_id: 'ANAL-CAL', correo: 'nicolas.prieto@lasante.com.co', sede: 'Planta Bogotá', fecha_ingreso: '2024-01-10' },
    { documento: '1014789654', nombre_completo: 'Silvia Juliana Duarte', cargo_id: 'ESP-REG', correo: 'silvia.duarte@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2023-05-02' },
    { documento: '1016543210', nombre_completo: 'Mateo Alejandro Suárez', cargo_id: 'ESP-COMP', correo: 'mateo.suarez@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2023-09-18' },
    { documento: '1015632147', nombre_completo: 'Alejandro Ruiz Peña', cargo_id: 'REP-MED', correo: 'alejandro.ruiz@lasante.com.co', sede: 'Bogotá Norte', fecha_ingreso: '2022-04-01' },
    { documento: '1023654987', nombre_completo: 'Catalina Benítez León', cargo_id: 'REP-MED', correo: 'catalina.benitez@lasante.com.co', sede: 'Bogotá Sur', fecha_ingreso: '2023-06-15' },
    { documento: '1030147852', nombre_completo: 'Gabriel José Rojas', cargo_id: 'REP-MED', correo: 'gabriel.rojas@lasante.com.co', sede: 'Bogotá Centro', fecha_ingreso: '2024-02-01' },
    { documento: '1018965412', nombre_completo: 'Daniela Marín Toro', cargo_id: 'REP-FAR', correo: 'daniela.marin@lasante.com.co', sede: 'Cundinamarca', fecha_ingreso: '2023-03-10' },
    { documento: '1025896321', nombre_completo: 'Óscar Iván Guzmán', cargo_id: 'REP-FAR', correo: 'oscar.guzman@lasante.com.co', sede: 'Bogotá', fecha_ingreso: '2024-05-20' },
    { documento: '1012345678', nombre_completo: 'Jessica Paola Martínez', cargo_id: 'ANAL-TH', correo: 'jessica.martinez@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2024-03-01' },
    { documento: '1098765432', nombre_completo: 'Pasante Compensación', cargo_id: 'PAS-COMP', correo: 'pasante.compensacion@lasante.com.co', sede: 'Sede Corporativa', fecha_ingreso: '2026-01-15' },
    { documento: '79111222', nombre_completo: 'Pedro José Cuervo', cargo_id: 'OPER-GRAN', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2019-11-04' },
    { documento: '79333444', nombre_completo: 'Álvaro Javier Montaña', cargo_id: 'OPER-GRAN', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2021-02-15' },
    { documento: '80222333', nombre_completo: 'Wilson Giovanny Acosta', cargo_id: 'OPER-GRAN', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2023-07-20' },
    { documento: '52111222', nombre_completo: 'Yolanda Esperanza Ramos', cargo_id: 'OPER-BLIS', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2018-05-10' },
    { documento: '52333444', nombre_completo: 'Gloria Inés Bohórquez', cargo_id: 'OPER-BLIS', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2020-09-01' },
    { documento: '1017889900', nombre_completo: 'Jefferson Yesid Parra', cargo_id: 'OPER-BLIS', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2022-11-14' },
    { documento: '1028776655', nombre_completo: 'Luz Marina Peñuela', cargo_id: 'OPER-BLIS', correo: '', sede: 'Planta Bogotá', fecha_ingreso: '2024-04-01' },
  ];

  for (const col of colabsSeed) {
    guardarColaborador(col, true);
  }

  guardarDescripcionCargo({
    cargo_id: 'COORD-COMP',
    version_doc: 'v2.0',
    mision:
      'Diseñar, modelar y administrar la arquitectura de cargos, equidad interna, bandas salariales, organigramas interactivos y esquemas de beneficios de Laboratorios La Santé, asegurando competitividad en el mercado farmacéutico y consistencia organizacional.',
    responsabilidades:
      '- Mantener y actualizar la estructura organizativa de cargos y organigramas corporativos.\n- Coordinar la valoración y descriptivos de cargo bajo criterios técnicos.\n- Modelar impactos financieros de ajustes salariales y aumentos por mérito.\n- Diseñar y custodiar la información para auditorías de calidad (GMP/ISO) respecto a idoneidad de cargos.',
    formacion_academica:
      'Profesional en Ingeniería Industrial, Administración de Empresas o Economía. Especialización deseable en Compensación o Gestión del Talento.',
    experiencia:
      'Mínimo 4 años de experiencia en áreas de compensación y desarrollo organizacional, preferiblemente en industria farmacéutica o manufactura.',
    competencias_tecnicas:
      'Metodología de Valoración de Cargos, Análisis Salarial, Excel Avanzado / Power BI, Legislación Laboral Colombiana.',
    competencias_organizacionales:
      'Pensamiento Analítico, Confidencialidad y Ética, Orientación a la Calidad, Comunicación Asertiva.',
    indicadores_gestion:
      'Índice de Equidad Interna (Compa-Ratio), Tiempo de actualización de organigramas y descriptivos (< 5 días), Tasa de retención en cargos clave.',
    autor: 'Talento Humano La Santé',
  });

  const sol = crearSolicitudAprobacion(
    'v1.0',
    'Estructura General La Santé',
    'Talento Humano y Compensación',
    'Actualización semestral de líneas de reporte y creación del área de validación.'
  );
  sol.fecha_solicitud = '2026-10-01 08:30:00';
  firmarYAprobarVersion(sol.id, 'Carlos Alberto Restrepo Gómez', 'Dirección General', true);

  initialized = true;
}
