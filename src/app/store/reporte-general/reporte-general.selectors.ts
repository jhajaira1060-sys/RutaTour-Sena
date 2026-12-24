import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ReporteGeneralState } from './reporte-general.reducer';

export const selectReporteGeneralState = createFeatureSelector<ReporteGeneralState>('reporteGeneral');

export const selectReporte = createSelector(selectReporteGeneralState, (s) => s.reporte);
export const selectDesde = createSelector(selectReporteGeneralState, (s) => s.desde);
export const selectHasta = createSelector(selectReporteGeneralState, (s) => s.hasta);
export const selectCargandoReporte = createSelector(selectReporteGeneralState, (s) => s.cargando);
export const selectErrorReporte = createSelector(selectReporteGeneralState, (s) => s.error);

/** Filas por agencia, de la que más vendió a la que menos (los totales los trae el servidor). */
export const selectFilasReporte = createSelector(selectReporte, (reporte) =>
  [...(reporte?.agencias ?? [])].sort((a, b) => Number(b.ventas.total) - Number(a.ventas.total))
);
