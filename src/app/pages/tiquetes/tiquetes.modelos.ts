// Modelos del módulo Tiquetes: un tiquete es el pago de una reserva de un paquete.

export type EstadoPago = 'pendiente' | 'aprobado' | 'rechazado';

export const ESTADOS_PAGO: EstadoPago[] = ['pendiente', 'aprobado', 'rechazado'];

/** Pago tal como lo devuelve /pago/. */
export interface Pago {
  id: number;
  precio: string | number;
  reserva_id: number;
  fecha_pago: string;
  referencia: string;
  comprobante: string | null;
  estado: string;
  motivo_rechazo: string;
  /** Auditoría: administrador que aprobó o rechazó y cuándo. */
  revisado_por?: string | null;
  revisado_en?: string | null;
  /** Si fue rechazado: hasta cuándo puede el cliente enviar otro comprobante. */
  reserva_vence_en?: string | null;
  /** Titular de la reserva, paquete y código: los trae /pago/ (el admin no ve en /usuario/ a los clientes de la app). */
  cliente: string;
  correo: string;
  paquete: string;
  codigo: string;
}

/** Reserva tal como la devuelve /reserva/ (solo lo que usamos). */
export interface ReservaBasica {
  id: number;
  usuario_id: number;
  paquete_id: number;
  codigo?: string;
  asientos?: string;
  /** Quién viaja si no es el titular ("" = el titular). */
  pasajero_nombre?: string;
  pasajero_documento?: string;
  /** Salida elegida (null en reservas antiguas sin viaje). */
  viaje_id?: number | null;
  viaje_fecha?: string | null;
  viaje_hora?: string | null;
  placa?: string | null;
}

/** Fila que se muestra en la tabla: el pago más el nombre del cliente y del paquete. */
export interface Tiquete {
  pago: Pago;
  codigo: string;
  cliente: string;
  correo: string;
  paquete: string;
  asientos: string;
  pasajero: string;
  pasajeroDocumento: string;
  viajeId: number | null;
  /** "2026-11-10 · 06:00" ('' si la reserva no tiene viaje). */
  viaje: string;
  placa: string;
}

/** Una opción del filtro por viaje. */
export interface OpcionViaje {
  id: number;
  texto: string;
}
