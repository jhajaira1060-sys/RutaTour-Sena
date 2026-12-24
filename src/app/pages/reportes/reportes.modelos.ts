// Modelos del módulo Reportes: novedades, quejas o incidentes que reportan las agencias y sus conductores.
// El Administrador ve las de su agencia; el Súper Admin las de todas (RUT-86).

export type CategoriaNovedad = 'accidente' | 'imprevisto' | 'otro';

/** Novedad tal como la devuelve /novedad/ (el backend ya trae paquete, bus, conductor y agencia). */
export interface Novedad {
  id: number;
  paquete_id: number | null;
  viaje_id: number | null;
  tipo: string;
  detalle: string;
  fecha: string;
  /** true = atendida. */
  resuelta: boolean;
  paquete: string | null;
  placa: string | null;
  conductor: string | null;
  agencia_id: number | null;
  agencia: string | null;
}

/** Filtro por estado de atención. */
export type FiltroEstado = 'todos' | 'pendiente' | 'atendida';

/** Fila que se muestra en la tabla. */
export interface Reporte {
  novedad: Novedad;
  categoria: CategoriaNovedad;
  /** Incidente grave = tipo accidente. */
  grave: boolean;
  paquete: string;
  placa: string;
  conductor: string;
  agencia: string;
}

/** Agrupa el texto libre de "tipo" en accidente, imprevisto u otro (sin tildes ni mayúsculas). */
export function categoriaDeTipo(tipo: string): CategoriaNovedad {
  const t = String(tipo ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  if (t.includes('accid')) {
    return 'accidente';
  }
  if (t.includes('imprev')) {
    return 'imprevisto';
  }
  return 'otro';
}

export const ETIQUETA_CATEGORIA: Record<CategoriaNovedad, string> = {
  accidente: 'Accidente',
  imprevisto: 'Imprevisto',
  otro: 'Otra novedad'
};
