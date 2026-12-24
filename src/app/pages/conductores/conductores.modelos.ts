// Modelos del módulo Conductores (un conductor es un usuario con rol_id 3).

export const ROL_CONDUCTOR_ID = 3;

export interface Conductor {
  id: number;
  nombre_completo: string;
  agencia_id: number;
  rol_id: number;
  tipo_documento: string;
  numero_documento: string;
  correo: string;
  telefono: string;
  licencia?: string;
  /** True si el conductor tiene licencia en PDF (lo ve cualquiera que pueda ver el usuario). */
  tiene_licencia_pdf?: boolean;
  /** URL absoluta del PDF (Cloudinary). Solo llega al superadmin o al admin de su agencia; si no, null. */
  licencia_pdf_url?: string | null;
  contrasena?: string;
  activo?: boolean;
  /** Foto de perfil (Cloudinary); null = sin foto. */
  foto_url?: string | null;
}

/** Límite del PDF de licencia: el mismo que valida el backend (LICENCIA_PDF_MAX_BYTES). */
export const LICENCIA_PDF_MAX_BYTES = 5 * 1024 * 1024;

/** Asignación conductor-bus guardada en el backend (/bus-conductor/). */
export interface Asignacion {
  id: number;
  bus_id: number;
  conductor_id: number;
  placa: string;
}

export interface Viaje {
  id: number;
  bus_id: number;
  estado: string;
  paquete?: string;
  fecha?: string;
  hora?: string;
}

export interface BusBasico {
  id: number;
  placa: string;
  agencia_id: number;
  marca: string;
  modelo: string;
}

export function estaSuspendido(conductor: Conductor): boolean {
  return conductor.activo === false;
}

export function iniciales(nombre: string): string {
  return String(nombre || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join('')
    .toUpperCase();
}
