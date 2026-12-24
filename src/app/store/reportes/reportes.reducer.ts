import { createReducer, on } from '@ngrx/store';
import { FiltroEstado, Novedad } from '../../pages/reportes/reportes.modelos';
import * as acciones from './reportes.actions';

export interface ReportesState {
  novedades: Novedad[];
  filtroCategoria: string;
  filtroEstado: FiltroEstado;
  /** Solo Súper Admin: null = todas las agencias. */
  filtroAgencia: number | null;
  /** Novedad abierta en el panel de detalle. */
  seleccionadaId: number | null;
  /** Novedad que se está marcando (para deshabilitar su botón). */
  marcandoId: number | null;
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialReportes: ReportesState = {
  novedades: [],
  filtroCategoria: 'todos',
  filtroEstado: 'todos',
  filtroAgencia: null,
  seleccionadaId: null,
  marcandoId: null,
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const reportesReducer = createReducer(
  estadoInicialReportes,
  on(acciones.cargarReportes, (estado) => ({ ...estado, cargando: true, errorCarga: '' })),
  on(acciones.cargarReportesOk, (estado, { novedades }) => ({ ...estado, novedades, cargando: false, errorCarga: '' })),
  on(acciones.cargarReportesError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.filtrarReportes, (estado, { categoria }) => ({ ...estado, filtroCategoria: categoria })),
  on(acciones.filtrarEstado, (estado, { estado: filtroEstado }) => ({ ...estado, filtroEstado })),
  on(acciones.filtrarAgencia, (estado, { agenciaId }) => ({ ...estado, filtroAgencia: agenciaId })),
  on(acciones.verNovedad, (estado, { id }) => ({ ...estado, seleccionadaId: id, errorAccion: '' })),
  on(acciones.marcarNovedad, (estado, { id }) => ({ ...estado, marcandoId: id, errorAccion: '' })),
  // Se reemplaza con lo que devolvió el servidor: el estado mostrado es el que quedó guardado.
  on(acciones.marcarNovedadOk, (estado, { novedad }) => ({
    ...estado,
    marcandoId: null,
    novedades: estado.novedades.map((n) => (n.id === novedad.id ? novedad : n))
  })),
  on(acciones.marcarNovedadError, (estado, { mensaje }) => ({ ...estado, marcandoId: null, errorAccion: mensaje }))
);
