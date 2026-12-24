import { mediaUrl } from '../../api';

// Modelos del módulo Paquetes (los mismos campos que devuelve el backend).

export interface Paquete {
  id: number;
  nombre: string;
  agencia_id: number;
  descripcion: string;
  duracion_estimada: string;
  estado: string;
  fecha_creacion: string;
  precio?: string;
  imagen?: string;
  image?: string;
  foto?: string;
  url_img?: string;
  imagenes?: Array<string | { imagen?: string; url_img?: string; url?: string }>;
  /** Algunos endpoints devuelven los destinos dentro del paquete. */
  destinos?: Destino[];
}

export interface Destino {
  id: number;
  nombre: string;
  departamento: string;
  descripcion: string;
  imagen?: string;
  image?: string;
  foto?: string;
  url_img?: string;
  imagenes?: Array<string | { imagen?: string; url_img?: string; url?: string }>;
  orden?: number;
  paquete?: number;
  paquete_id?: number;
}

export interface Agencia {
  id: number;
  nombre: string;
}

export interface PaqueteDestino {
  id: number;
  paquete_id: number;
  destino_id: number;
}

/** Itinerario del paquete (tabla /itinerario/). */
export interface Ruta {
  id: number;
  titulo: string;
  paquete_id: number;
  dia: string;
  descripcion: string;
  hora: string;
  lugar: string;
  /** Punto de la parada (opcional): con él, el conductor solo la marca estando a menos de 200 m. */
  lat?: number | null;
  lng?: number | null;
}

/**
 * Lee "lat, lng" tal como se copia de Google Maps (clic derecho sobre el lugar).
 * '' = sin coordenadas (son opcionales); null = el texto no es un punto válido.
 */
export function leerCoordenadas(texto: string): { lat: number; lng: number } | '' | null {
  const limpio = String(texto ?? '').trim();
  if (!limpio) {
    return '';
  }
  const partes = limpio.split(/[,;\s]+/).filter(Boolean);
  if (partes.length !== 2) {
    return null;
  }
  const [lat, lng] = partes.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  // El backend guarda 6 decimales (~10 cm).
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}

/** Foto de un destino (tabla /imagen/). */
export interface ImagenDestino {
  id: number;
  url_img: string;
  destino_id: number;
  descripcion?: string;
}

/**
 * Mensaje de error del precio de un paquete ("" si es válido). HU-W-21: vacío, no numérico
 * o menor o igual a 0 no se envía al servidor.
 */
export function errorPrecio(valor: unknown): string {
  const texto = String(valor ?? '').trim();
  if (!texto) {
    return 'El precio es obligatorio.';
  }
  const numero = Number(texto.replace(',', '.'));
  if (!Number.isFinite(numero)) {
    return 'El precio debe ser un número.';
  }
  if (numero <= 0) {
    return 'El precio debe ser mayor que 0.';
  }
  return '';
}

export const ESTADOS_PAQUETE = ['activo', 'inactivo', 'borrador'];

/** Texto para mostrar: "activo" -> "Activo". El valor que se guarda no cambia. */
export function etiquetaEstado(estado: string | null | undefined): string {
  const texto = String(estado || '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function estaSuspendido(paquete: Paquete): boolean {
  return String(paquete.estado || '').toLowerCase() === 'suspendido';
}

/** Convierte una ruta de imagen del backend (relativa o completa) en una URL usable. */
export function urlMedia(cruda: string | null | undefined): string {
  return mediaUrl(cruda ?? '');
}

/** Imagen propia del registro (paquete o destino), si el backend la devuelve (imagen, url_img, imagenes...). */
export function urlImagen(item: Destino | Paquete | null | undefined): string {
  return mediaUrl(item);
}

/** Salida de un paquete tal como la devuelve /viaje/?paquete_id= (solo lo que usa la lista de pasajeros). */
export interface Salida {
  id: number;
  paquete_id: number;
  placa: string;
  fecha: string;
  hora: string;
  /** PROGRAMADO, EN_CURSO o COMPLETADO. */
  estado: string;
}

/** Pasajero tal como lo devuelve /paquete/<id>/pasajeros/?pago=aprobado. "id" es el id de la reserva. */
export interface Pasajero {
  id: number;
  nombre: string;
  documento: string;
  codigo: string;
  asiento: string;
  /** Abordaje: PENDIENTE, ABORDO o AUSENTE. */
  estado: string;
  pago_estado: string;
  viaje_id: number | null;
  viaje_fecha: string | null;
  viaje_hora: string | null;
}

export const ETIQUETA_SALIDA: Record<string, string> = {
  PROGRAMADO: 'Programado',
  EN_CURSO: 'En curso',
  COMPLETADO: 'Completado'
};

export const ETIQUETA_ABORDAJE: Record<string, string> = {
  PENDIENTE: 'Por abordar',
  ABORDO: 'A bordo',
  AUSENTE: 'Ausente'
};
