// Reporte de operación, ventas y ocupación (RUT-85, HU-W-13), tal como lo devuelve /dashboard/reporte/.
// Súper Admin: una fila por agencia + totales. Administrador: solo su agencia.

export interface VentasReporte {
  pagos_aprobados: number;
  /** Suma de los pagos aprobados, con 2 decimales ("1250000.00"). */
  total: string;
}

export interface OcupacionReporte {
  viajes: number;
  sillas_ofrecidas: number;
  sillas_reservadas: number;
  porcentaje: number;
}

export interface OperacionReporte {
  viajes_programados: number;
  viajes_en_curso: number;
  viajes_completados: number;
  novedades: number;
  novedades_atendidas: number;
  incidentes_graves: number;
  buses_activos: number;
  conductores: number;
}

export interface FilaReporte {
  agencia_id: number;
  agencia: string;
  activo: boolean;
  ventas: VentasReporte;
  ocupacion: OcupacionReporte;
  operacion: OperacionReporte;
}

export interface TotalesReporte {
  agencias: number;
  ventas: VentasReporte;
  ocupacion: OcupacionReporte;
  operacion: OperacionReporte;
}

export interface ReporteGeneral {
  desde: string;
  hasta: string;
  agencias: FilaReporte[];
  totales: TotalesReporte;
}

/** AAAA-MM-DD de una fecha en la hora local del navegador. */
export function fechaIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Rango por defecto: del día 1 del mes actual a hoy (el mismo que usa el backend sin fechas). */
export function rangoDelMes(hoy: Date): { desde: string; hasta: string } {
  return { desde: fechaIso(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: fechaIso(hoy) };
}
