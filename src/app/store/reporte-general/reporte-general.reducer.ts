import { createReducer, on } from '@ngrx/store';
import { ReporteGeneral } from '../../pages/reporte-general/reporte-general.modelos';
import * as acciones from './reporte-general.actions';

export interface ReporteGeneralState {
  /** Rango pedido (AAAA-MM-DD). Vacío hasta que se genera el primero. */
  desde: string;
  hasta: string;
  reporte: ReporteGeneral | null;
  cargando: boolean;
  error: string;
}

export const estadoInicialReporteGeneral: ReporteGeneralState = {
  desde: '',
  hasta: '',
  reporte: null,
  cargando: false,
  error: ''
};

export const reporteGeneralReducer = createReducer(
  estadoInicialReporteGeneral,
  // Mientras llega el nuevo se conserva el anterior en pantalla; el rango mostrado es el del reporte.
  on(acciones.generarReporte, (estado, { desde, hasta }) => ({ ...estado, desde, hasta, cargando: true, error: '' })),
  on(acciones.generarReporteOk, (estado, { reporte }) => ({ ...estado, reporte, cargando: false })),
  on(acciones.generarReporteError, (estado, { mensaje }) => ({ ...estado, cargando: false, error: mensaje }))
);
