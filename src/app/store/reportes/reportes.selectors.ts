import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ReportesState } from './reportes.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { formatearFecha } from '../../shared/formato';
import { ETIQUETA_CATEGORIA, Reporte, categoriaDeTipo } from '../../pages/reportes/reportes.modelos';

export const selectReportesState = createFeatureSelector<ReportesState>('reportes');

export const selectFiltroCategoria = createSelector(selectReportesState, (s) => s.filtroCategoria);
export const selectFiltroEstado = createSelector(selectReportesState, (s) => s.filtroEstado);
export const selectFiltroAgencia = createSelector(selectReportesState, (s) => s.filtroAgencia);
export const selectCargandoReportes = createSelector(selectReportesState, (s) => s.cargando);
export const selectErrorCargaReportes = createSelector(selectReportesState, (s) => s.errorCarga);
export const selectErrorAccionReportes = createSelector(selectReportesState, (s) => s.errorAccion);
export const selectMarcandoId = createSelector(selectReportesState, (s) => s.marcandoId);

/** Cada novedad lista para la tabla, de la más reciente a la más antigua. */
export const selectReportes = createSelector(selectReportesState, (s): Reporte[] =>
  s.novedades
    .map((novedad) => {
      const categoria = categoriaDeTipo(novedad.tipo);
      return {
        novedad,
        categoria,
        grave: categoria === 'accidente',
        paquete: novedad.paquete || 'Sin paquete',
        placa: novedad.placa || 'Sin bus',
        conductor: novedad.conductor || 'Sin conductor',
        agencia: novedad.agencia || 'Sin agencia'
      };
    })
    .sort((a, b) => new Date(b.novedad.fecha).getTime() - new Date(a.novedad.fecha).getTime())
);

/** Agencias que tienen novedades (para el filtro del Súper Admin), por nombre. */
export const selectAgenciasDeReportes = createSelector(selectReportes, (reportes) => {
  const porId = new Map<number, string>();
  reportes.forEach((r) => {
    if (r.novedad.agencia_id != null) {
      porId.set(r.novedad.agencia_id, r.agencia);
    }
  });
  return Array.from(porId, ([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
});

/** Novedades de la agencia elegida (o de todas). Los conteos se calculan sobre esta lista. */
const selectReportesDeAgencia = createSelector(selectReportes, selectFiltroAgencia, (reportes, agenciaId) =>
  agenciaId == null ? reportes : reportes.filter((r) => r.novedad.agencia_id === agenciaId)
);

/** Cuántas novedades hay por categoría (para los botones de filtro). */
export const selectConteoCategorias = createSelector(selectReportesDeAgencia, (reportes) => ({
  todos: reportes.length,
  accidente: reportes.filter((r) => r.categoria === 'accidente').length,
  imprevisto: reportes.filter((r) => r.categoria === 'imprevisto').length,
  otro: reportes.filter((r) => r.categoria === 'otro').length
}));

export const selectConteoEstados = createSelector(selectReportesDeAgencia, (reportes) => ({
  todos: reportes.length,
  pendiente: reportes.filter((r) => !r.novedad.resuelta).length,
  atendida: reportes.filter((r) => r.novedad.resuelta).length
}));

/** Novedades que pasan todos los filtros y el buscador. */
export const selectReportesFiltrados = createSelector(
  selectReportesDeAgencia,
  selectFiltroCategoria,
  selectFiltroEstado,
  selectBusquedaNormalizada,
  (reportes, categoria, estado, busqueda): Reporte[] =>
    reportes
      .filter((r) => categoria === 'todos' || r.categoria === categoria)
      .filter((r) => estado === 'todos' || (estado === 'atendida') === r.novedad.resuelta)
      .filter((r) =>
        coincide(
          busqueda,
          r.novedad.tipo,
          ETIQUETA_CATEGORIA[r.categoria],
          r.novedad.detalle,
          r.paquete,
          r.placa,
          r.conductor,
          r.agencia,
          formatearFecha(r.novedad.fecha)
        )
      )
);

export const selectReportesDePagina = createSelector(selectReportesFiltrados, selectPagina, (f, pagina) =>
  paginar(f, pagina)
);

/** Novedad abierta en el panel de detalle (null si no hay ninguna o ya no existe). */
export const selectReporteSeleccionado = createSelector(
  selectReportes,
  selectReportesState,
  (reportes, s): Reporte | null => reportes.find((r) => r.novedad.id === s.seleccionadaId) ?? null
);
