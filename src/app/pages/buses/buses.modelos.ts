// Modelos del módulo Buses (los mismos campos que devuelve el backend).

export interface Bus {
  id: number;
  placa: string;
  agencia_id: number;
  tipo_bus_id: number;
  marca: string;
  marca_id?: number | null;
  modelo: string;
  estado: string;
  fecha_registro: string;
  conductor_id?: number | null;
}

export interface Marca {
  id: number;
  nombre: string;
}

export interface Agencia {
  id: number;
  nombre: string;
}

export interface TipoBus {
  id: number;
  nombre: string;
  agencia_id?: number;
  capacidad?: number;
  descripcion?: string;
}

/** Datos para crear un tipo de bus (POST /tipobus/). El backend valida que agencia_id sea tuya. */
export interface TipoBusNuevo {
  nombre: string;
  agencia_id: number;
  capacidad: number;
  descripcion: string;
}

/** Estados válidos del bus: el valor (minúscula) es el mismo que acepta el backend. */
export const ESTADOS_BUS = [
  { valor: 'activo', texto: 'Activo' },
  { valor: 'inactivo', texto: 'Inactivo' },
  { valor: 'mantenimiento', texto: 'En mantenimiento' }
];

export interface PaqueteBasico {
  id: number;
  nombre: string;
  /** activo, inactivo, borrador, suspendido o agotado. Solo los 'activo' se programan en viajes. */
  estado?: string;
  agencia_id: number;
}

/** Salida programada de un paquete en un bus (el conductor la hereda por su bus). */
export interface Viaje {
  id: number;
  paquete_id: number;
  paquete: string;
  bus_id: number;
  fecha: string;
  hora: string;
  estado: string;
}

/**
 * Sillas de un bus (GET/POST /bus/<id>/asientos/). El mapa de sillas pertenece al TIPO de bus,
 * así que todos los buses de ese tipo comparten la misma cantidad (buses_mismo_tipo).
 */
export interface AsientosBus {
  bus_id: number;
  placa: string;
  tipo_bus_id: number;
  tipo_bus_nombre: string;
  capacidad: number;
  cantidad: number;
  buses_mismo_tipo: number;
  mensaje?: string;
}
