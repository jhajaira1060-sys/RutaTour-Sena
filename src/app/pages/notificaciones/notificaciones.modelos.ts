/** Notificación del servidor (GET /notificaciones/ y payload del WebSocket). */
export interface Notificacion {
  /** null si el servidor emitió un aviso antiguo sin id (solo titulo/mensaje/fecha). */
  id: number | null;
  tipo: string;
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
  referencia_id: number | null;
  referencia_tipo: string;
}

export const TIPO_NOVEDAD = 'NOVEDAD_INCIDENTE';

/** Acepta la notificación del historial REST (fecha_creacion) y la del WebSocket (fecha). */
export function desdeServidor(d: Record<string, unknown>): Notificacion {
  return {
    id: typeof d['id'] === 'number' ? d['id'] : null,
    tipo: String(d['tipo'] ?? ''),
    titulo: String(d['titulo'] ?? ''),
    mensaje: String(d['mensaje'] ?? ''),
    fecha: String(d['fecha_creacion'] ?? d['fecha'] ?? ''),
    leida: d['leida'] === true,
    referencia_id: typeof d['referencia_id'] === 'number' ? d['referencia_id'] : null,
    referencia_tipo: String(d['referencia_tipo'] ?? '')
  };
}

/** Texto de un mensaje WebSocket -> Notificacion; null si no es JSON o le faltan titulo y mensaje (nunca lanza). */
export function parsearAlerta(texto: unknown): Notificacion | null {
  if (typeof texto !== 'string') {
    return null;
  }
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!datos || typeof datos !== 'object') {
    return null;
  }
  const d = datos as Record<string, unknown>;
  return typeof d['titulo'] === 'string' && typeof d['mensaje'] === 'string' ? desdeServidor(d) : null;
}

/** Mezcla sin repetir por id y deja la más reciente primero. */
export function combinarNotificaciones(actual: Notificacion[], nuevas: Notificacion[]): Notificacion[] {
  const porId = new Map<number, Notificacion>();
  const sinId: Notificacion[] = [];
  for (const n of [...actual, ...nuevas]) {
    if (n.id === null) {
      sinId.push(n);
    } else {
      porId.set(n.id, { ...porId.get(n.id), ...n });
    }
  }
  return [...porId.values(), ...sinId].sort(
    (a, b) => (Date.parse(b.fecha) || 0) - (Date.parse(a.fecha) || 0) || (b.id ?? 0) - (a.id ?? 0)
  );
}
