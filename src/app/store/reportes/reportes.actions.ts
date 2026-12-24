import { createAction, props } from '@ngrx/store';
import { FiltroEstado, Novedad } from '../../pages/reportes/reportes.modelos';

export const cargarReportes = createAction('[Reportes] Cargar');
export const cargarReportesOk = createAction('[Reportes] Cargar OK', props<{ novedades: Novedad[] }>());
export const cargarReportesError = createAction('[Reportes] Cargar error', props<{ mensaje: string }>());
/** Filtro de la lista: 'todos', 'accidente', 'imprevisto' u 'otro'. */
export const filtrarReportes = createAction('[Reportes] Filtrar por tipo', props<{ categoria: string }>());
/** Filtro por estado de atención: 'todos', 'pendiente' o 'atendida'. */
export const filtrarEstado = createAction('[Reportes] Filtrar por estado', props<{ estado: FiltroEstado }>());
/** Solo Súper Admin: null = todas las agencias. */
export const filtrarAgencia = createAction('[Reportes] Filtrar por agencia', props<{ agenciaId: number | null }>());

/** Abre (o cierra con null) el detalle de una novedad. */
export const verNovedad = createAction('[Reportes] Ver detalle', props<{ id: number | null }>());

/** Marcar como atendida (resuelta = true) o reabrir (false). El cambio se guarda en la API. */
export const marcarNovedad = createAction('[Reportes] Marcar novedad', props<{ id: number; resuelta: boolean }>());
export const marcarNovedadOk = createAction('[Reportes] Marcar novedad OK', props<{ novedad: Novedad }>());
export const marcarNovedadError = createAction('[Reportes] Marcar novedad error', props<{ mensaje: string }>());
