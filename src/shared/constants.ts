export const COLOR_PRIMARY = '#004B87';
export const COLOR_SECONDARY = '#00A3E0';
export const COLOR_ACCENT = '#00A896';
export const COLOR_BG_LIGHT = '#F4F7FB';
export const COLOR_DARK = '#1E293B';

export const NIVELES_LS = [
  'Comite Ejecutivo',
  'Grupo Gerencial',
  'Coordinador/Supervisor',
  'Especialista',
  'Ventas',
  'Administrativo',
  'Operativo',
] as const;

export type NivelLS = (typeof NIVELES_LS)[number] | string;

export interface NivelColorScheme {
  bg: string;
  border: string;
  text: string;
  badge: string;
  badge_text: string;
}

export const NIVEL_LS_COLORS: Record<string, NivelColorScheme> = {
  'Comite Ejecutivo': {
    bg: '#4A154B',
    border: '#2E0830',
    text: '#FFFFFF',
    badge: 'rgba(74, 21, 75, 0.12)',
    badge_text: '#4A154B',
  },
  'Grupo Gerencial': {
    bg: '#004B87',
    border: '#002F54',
    text: '#FFFFFF',
    badge: 'rgba(0, 75, 135, 0.12)',
    badge_text: '#004B87',
  },
  'Coordinador/Supervisor': {
    bg: '#00838F',
    border: '#005662',
    text: '#FFFFFF',
    badge: 'rgba(0, 131, 143, 0.12)',
    badge_text: '#00838F',
  },
  Especialista: {
    bg: '#6366F1',
    border: '#4338CA',
    text: '#FFFFFF',
    badge: 'rgba(99, 102, 241, 0.12)',
    badge_text: '#4338CA',
  },
  Ventas: {
    bg: '#D97706',
    border: '#B45309',
    text: '#FFFFFF',
    badge: 'rgba(217, 119, 6, 0.12)',
    badge_text: '#B45309',
  },
  Administrativo: {
    bg: '#2563EB',
    border: '#1D4ED8',
    text: '#FFFFFF',
    badge: 'rgba(37, 99, 235, 0.12)',
    badge_text: '#1D4ED8',
  },
  Operativo: {
    bg: '#475569',
    border: '#334155',
    text: '#FFFFFF',
    badge: 'rgba(71, 85, 105, 0.12)',
    badge_text: '#334155',
  },
};

export const ESTADOS_APROBACION = [
  'Borrador',
  'En Revisión',
  'Aprobado Oficial',
  'Histórico',
] as const;

export interface Antiguedad {
  anios: number;
  meses: number;
  dias_totales: number;
  texto: string;
}

export interface Cargo {
  id: string;
  nombre_cargo: string;
  area: string;
  departamento: string;
  reporta_a: string | null;
  nivel_ls: string;
  mision: string;
  requisitos_educacion: string;
  experiencia_minima: string;
  competencias_clave: string;
  archivo_descripcion?: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
  total_ocupantes?: number;
  nombre_cargo_superior?: string | null;
  ocupantes?: Colaborador[];
}

export interface Colaborador {
  id: number;
  documento: string;
  nombre_completo: string;
  cargo_id: string;
  correo: string;
  sede: string;
  fecha_ingreso: string;
  estado: string;
  nombre_cargo?: string;
  area?: string;
  nivel_ls?: string;
  antiguedad?: Antiguedad;
}

export interface TreeNode {
  id: string;
  name: string;
  area: string;
  nivel_ls: string;
  reporta_a: string | null;
  mision?: string;
  requisitos_educacion?: string;
  experiencia_minima?: string;
  competencias_clave?: string;
  total_ocupantes: number;
  ocupantes: Colaborador[];
  children: TreeNode[];
}

export interface Aprobacion {
  id: number;
  version: string;
  area_alcance: string;
  solicitado_por: string;
  aprobado_por: string | null;
  cargo_aprobador: string | null;
  estado: string;
  fecha_solicitud: string;
  fecha_aprobacion: string | null;
  hash_verificacion: string | null;
  comentarios_cambios: string;
  has_pdf: boolean;
}

export interface DescripcionCargo {
  id?: number;
  cargo_id: string;
  version_doc: string;
  mision: string;
  responsabilidades: string;
  formacion_academica: string;
  experiencia: string;
  competencias_tecnicas: string;
  competencias_organizacionales: string;
  indicadores_gestion: string;
  autor: string;
  fecha_actualizacion?: string;
}

export interface ExternalAttachment {
  id: number;
  cargo_id: string;
  filename: string;
  mimetype: string;
  size: number;
  uploaded_at: string;
}
