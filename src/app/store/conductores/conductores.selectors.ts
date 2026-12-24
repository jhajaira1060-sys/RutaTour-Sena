import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ConductoresState } from './conductores.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { Conductor, estaSuspendido } from '../../pages/conductores/conductores.modelos';

export const selectConductoresState = createFeatureSelector<ConductoresState>('conductores');

export const selectConductores = createSelector(selectConductoresState, (s) => s.conductores);
export const selectBusesConductores = createSelector(selectConductoresState, (s) => s.buses);
export const selectAsignaciones = createSelector(selectConductoresState, (s) => s.asignaciones);
export const selectViajesConductores = createSelector(selectConductoresState, (s) => s.viajes);
export const selectCargandoConductores = createSelector(selectConductoresState, (s) => s.cargando);
export const selectErrorCargaConductores = createSelector(selectConductoresState, (s) => s.errorCarga);
export const selectErrorAccionConductores = createSelector(selectConductoresState, (s) => s.errorAccion);

/** Texto del bus de cada conductor: { [conductorId]: 'ABC123 · Chevrolet' } (sin entrada = sin bus). */
export const selectBusPorConductor = createSelector(selectAsignaciones, selectBusesConductores, (asignaciones, buses) => {
  const resultado: Record<number, string> = {};
  asignaciones.forEach((a) => {
    const bus = buses.find((b) => b.id === a.bus_id);
    resultado[a.conductor_id] = bus ? `${bus.placa} · ${bus.marca}` : a.placa || 'Bus asignado';
  });
  return resultado;
});

/** Viajes por realizar de cada conductor (los del bus asignado que no están COMPLETADO). */
export const selectViajesPendientesPorConductor = createSelector(selectAsignaciones, selectViajesConductores, (asignaciones, viajes) => {
  const resultado: Record<number, typeof viajes> = {};
  asignaciones.forEach((a) => {
    resultado[a.conductor_id] = viajes.filter((v) => v.bus_id === a.bus_id && v.estado !== 'COMPLETADO');
  });
  return resultado;
});

/** Conductores que coinciden con el buscador (nombre, correo, documento, teléfono, estado y bus). */
export const selectConductoresFiltrados = createSelector(
  selectConductores,
  selectBusPorConductor,
  selectBusquedaNormalizada,
  (conductores, buses, busqueda): Conductor[] =>
    conductores.filter((c) =>
      coincide(busqueda, c.nombre_completo, c.correo, c.numero_documento, c.telefono, estaSuspendido(c) ? 'suspendido' : 'activo', buses[c.id])
    )
);

export const selectConductoresDePagina = createSelector(selectConductoresFiltrados, selectPagina, (f, pagina) => paginar(f, pagina));

export const selectConductorPorId = (id: number) =>
  createSelector(selectConductores, (conductores) => conductores.find((c) => c.id === id) ?? null);
