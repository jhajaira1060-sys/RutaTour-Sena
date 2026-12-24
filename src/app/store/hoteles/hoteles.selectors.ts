import { createFeatureSelector, createSelector } from '@ngrx/store';
import { HotelesState } from './hoteles.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { Hotel } from '../../pages/hoteles/hoteles.modelos';

export const selectHotelesState = createFeatureSelector<HotelesState>('hoteles');

export const selectHoteles = createSelector(selectHotelesState, (s) => s.hoteles);
export const selectDestinosHoteles = createSelector(selectHotelesState, (s) => s.destinos);
export const selectCargandoHoteles = createSelector(selectHotelesState, (s) => s.cargando);
export const selectErrorCargaHoteles = createSelector(selectHotelesState, (s) => s.errorCarga);
export const selectErrorAccionHoteles = createSelector(selectHotelesState, (s) => s.errorAccion);

/** Nombre del destino por id: { [destinoId]: 'Salento' }. */
export const selectNombresDestino = createSelector(selectDestinosHoteles, (destinos) => {
  const nombres: Record<number, string> = {};
  destinos.forEach((d) => (nombres[d.id] = d.nombre));
  return nombres;
});

/** Hoteles que coinciden con el buscador (nombre, destino, dirección, teléfono y descripción). */
export const selectHotelesFiltrados = createSelector(
  selectHoteles,
  selectNombresDestino,
  selectBusquedaNormalizada,
  (hoteles, destinos, busqueda): Hotel[] =>
    hoteles.filter((h) => coincide(busqueda, h.nombre, destinos[h.destino_id], h.direccion, h.telefono, h.descripcion))
);

export const selectHotelesDePagina = createSelector(selectHotelesFiltrados, selectPagina, (f, pagina) => paginar(f, pagina));

export const selectHotelPorId = (id: number) =>
  createSelector(selectHoteles, (hoteles) => hoteles.find((h) => h.id === id) ?? null);
