/** Funciones pequeñas para mostrar fechas y dinero igual en todas las páginas. */

/** "2026-10-23T15:30:00Z" -> "23 oct 2026, 10:30 a. m." (hora de Colombia). Si no es una fecha válida devuelve '-'. */
export function formatearFecha(valor: string | null | undefined): string {
  if (!valor) {
    return '-';
  }
  const fecha = new Date(valor);
  if (isNaN(fecha.getTime())) {
    return String(valor);
  }
  return fecha.toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** "150000" -> "$ 150.000" (pesos colombianos). */
export function formatearPrecio(valor: string | number | null | undefined): string {
  const numero = Number(valor);
  if (valor == null || valor === '' || isNaN(numero)) {
    return '-';
  }
  return numero.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/**
 * "2026-11-01" -> "1 nov 2026". Para fechas sin hora (rangos de reportes, fecha de registro).
 * Lee el día tal como viene escrito, sin pasar por la zona horaria, para que no se corra un día.
 */
export function formatearDia(valor: string | null | undefined): string {
  if (!valor) {
    return '-';
  }
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor));
  if (!partes) {
    return String(valor);
  }
  const mes = MESES[Number(partes[2]) - 1];
  return mes ? `${Number(partes[3])} ${mes} ${partes[1]}` : String(valor);
}

/** contar(1, 'pago', 'pagos') -> "1 pago"; contar(0, 'pago', 'pagos') -> "0 pagos". */
export function contar(cantidad: number | null | undefined, uno: string, varios: string): string {
  const n = Number(cantidad) || 0;
  return `${n} ${n === 1 ? uno : varios}`;
}

const ETIQUETAS_ESTADO_VIAJE: Record<string, string> = {
  PROGRAMADO: 'Programado',
  EN_CURSO: 'En curso',
  COMPLETADO: 'Completado',
};

/** "EN_CURSO" -> "En curso". Lo que no conoce lo deja igual. */
export function etiquetaEstadoViaje(estado: string | null | undefined): string {
  const clave = String(estado || '');
  return ETIQUETAS_ESTADO_VIAJE[clave] ?? (clave || '-');
}

/** Clase de la etiqueta (.status-pill) de un viaje: en curso verde, programado azul, completado gris. */
export function claseEstadoViaje(estado: string | null | undefined): string {
  if (estado === 'PROGRAMADO') return 'is-info';
  if (estado === 'COMPLETADO') return 'is-off';
  return '';
}
