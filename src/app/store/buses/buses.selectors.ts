import { createFeatureSelector, createSelector } from '@ngrx/store';
import { BusesState } from './buses.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { Bus } from '../../pages/buses/buses.modelos';

export const selectBusesState = createFeatureSelector<BusesState>('buses');

export const selectBuses = createSelector(selectBusesState, (s) => s.buses);
export const selectAgenciasBuses = createSelector(selectBusesState, (s) => s.agencias);
export const selectTiposBus = createSelector(selectBusesState, (s) => s.tiposBus);
export const selectPaquetesBuses = createSelector(selectBusesState, (s) => s.paquetes);
export const selectCargandoBuses = createSelector(selectBusesState, (s) => s.cargando);
export const selectErrorCargaBuses = createSelector(selectBusesState, (s) => s.errorCarga);
export const selectErrorAccionBuses = createSelector(selectBusesState, (s) => s.errorAccion);

/** Nombre del tipo de bus por id: { [tipoId]: 'Microbús' }. */
export const selectNombresTipo = createSelector(selectTiposBus, (tipos) => {
  const nombres: Record<number, string> = {};
  tipos.forEach((t) => (nombres[t.id] = t.nombre));
  return nombres;
});

/** Buses que coinciden con el buscador de la barra superior (placa, marca, modelo, estado y tipo). */
export const selectBusesFiltrados = createSelector(
  selectBuses,
  selectNombresTipo,
  selectBusquedaNormalizada,
  (buses, tipos, busqueda): Bus[] =>
    buses.filter((b) => coincide(busqueda, b.placa, b.marca, b.modelo, b.estado, tipos[b.tipo_bus_id]))
);

export const selectBusesDePagina = createSelector(selectBusesFiltrados, selectPagina, (f, pagina) => paginar(f, pagina));

export const selectBusPorId = (busId: number) =>
  createSelector(selectBuses, (buses) => buses.find((b) => b.id === busId) ?? null);
