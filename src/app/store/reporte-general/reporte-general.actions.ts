import { createAction, props } from '@ngrx/store';
import { ReporteGeneral } from '../../pages/reporte-general/reporte-general.modelos';

// Reporte de operación, ventas y ocupación por rango de fechas (RUT-85).

export const generarReporte = createAction('[Reporte general] Generar', props<{ desde: string; hasta: string }>());
export const generarReporteOk = createAction('[Reporte general] Generar OK', props<{ reporte: ReporteGeneral }>());
export const generarReporteError = createAction('[Reporte general] Generar error', props<{ mensaje: string }>());
