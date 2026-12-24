import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DestinosState } from './destinos.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { Destino } from '../../pages/destinos/destinos.modelos';

export const selectDestinosState = createFeatureSelector<DestinosState>('destinos');

export const selectDestinosLista = createSelector(selectDestinosState, (s) => s.destinos);
export const selectHotelesDestinos = createSelector(selectDestinosState, (s) => s.hoteles);
export const selectImagenesDestinos = createSelector(selectDestinosState, (s) => s.imagenes);
export const selectCargandoDestinos = createSelector(selectDestinosState, (s) => s.cargando);
export const selectErrorCargaDestinos = createSelector(selectDestinosState, (s) => s.errorCarga);
export const selectErrorAccionDestinos = createSelector(selectDestinosState, (s) => s.errorAccion);

/** Nombres de los hoteles de cada destino: { [destinoId]: 'Hotel A, Hotel B' }. */
export const selectNombresHoteles = createSelector(selectHotelesDestinos, (hoteles) => {
  const nombres: Record<number, string[]> = {};
  hoteles.forEach((h) => {
    const id = Number(h.destino_id);
    (nombres[id] ??= []).push(h.nombre);
  });
  return nombres;
});

/** Destinos que coinciden con el buscador (nombre, departamento, descripción y hoteles). */
export const selectDestinosFiltrados = createSelector(
  selectDestinosLista,
  selectNombresHoteles,
  selectBusquedaNormalizada,
  (destinos, hoteles, busqueda): Destino[] =>
    destinos.filter((d) => coincide(busqueda, d.nombre, d.departamento, d.descripcion, (hoteles[d.id] ?? []).join(' ')))
);

export const selectDestinosDePagina = createSelector(selectDestinosFiltrados, selectPagina, (f, pagina) => paginar(f, pagina));

export const selectDestinoPorId = (id: number) =>
  createSelector(selectDestinosLista, (destinos) => destinos.find((d) => d.id === id) ?? null);
