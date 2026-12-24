import { createFeatureSelector, createSelector } from '@ngrx/store';
import { PaquetesState } from './paquetes.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar, totalDePaginas } from '../../shared/paginador/paginador';
import { Destino, Paquete, urlImagen, urlMedia } from '../../pages/paquetes/paquetes.modelos';

export const selectPaquetesState = createFeatureSelector<PaquetesState>('paquetes');

export const selectPaquetes = createSelector(selectPaquetesState, (s) => s.paquetes);
export const selectDestinos = createSelector(selectPaquetesState, (s) => s.destinos);
export const selectAgencias = createSelector(selectPaquetesState, (s) => s.agencias);
export const selectRelaciones = createSelector(selectPaquetesState, (s) => s.relaciones);
export const selectRutas = createSelector(selectPaquetesState, (s) => s.rutas);
export const selectErrorRutas = createSelector(selectPaquetesState, (s) => s.errorRutas);
export const selectImagenes = createSelector(selectPaquetesState, (s) => s.imagenes);
export const selectCargandoPaquetes = createSelector(selectPaquetesState, (s) => s.cargando);
export const selectErrorCarga = createSelector(selectPaquetesState, (s) => s.errorCarga);
export const selectErrorAccion = createSelector(selectPaquetesState, (s) => s.errorAccion);

/** Cantidad de destinos de cada paquete: { [paqueteId]: n }. */
export const selectCantidadDestinos = createSelector(selectRelaciones, (relaciones) => {
  const cantidades: Record<number, number> = {};
  relaciones.forEach((rel) => {
    const id = Number(rel.paquete_id);
    cantidades[id] = (cantidades[id] ?? 0) + 1;
  });
  return cantidades;
});

/** Paquetes que coinciden con el buscador de la barra superior (nombre, estado, descripción). */
export const selectPaquetesFiltrados = createSelector(
  selectPaquetes,
  selectBusquedaNormalizada,
  (paquetes, busqueda): Paquete[] =>
    paquetes.filter((p) => coincide(busqueda, p.nombre, p.estado, p.descripcion, p.precio))
);

export const selectPaquetesDePagina = createSelector(
  selectPaquetesFiltrados,
  selectPagina,
  (filtrados, pagina) => paginar(filtrados, pagina)
);

export const selectTotalPaginasPaquetes = createSelector(selectPaquetesFiltrados, (f) => totalDePaginas(f.length));

/** Destinos de un paquete, cada uno con su foto: primero la de /imagen/ y, si no hay, la propia del destino. */
export const selectDestinosDePaquete = (paqueteId: number) =>
  createSelector(selectDestinos, selectRelaciones, selectImagenes, (destinos, relaciones, imagenes) => {
    const ids = relaciones.filter((r) => Number(r.paquete_id) === paqueteId).map((r) => Number(r.destino_id));
    return destinos
      .filter((d: Destino) => ids.includes(d.id))
      .map((d) => {
        const foto = imagenes.find((img) => Number(img.destino_id) === d.id);
        return { destino: d, imagen: urlMedia(foto?.url_img) || urlImagen(d) };
      });
  });

export const selectRutasDePaquete = (paqueteId: number) =>
  createSelector(selectRutas, (rutas) => rutas.filter((r) => Number(r.paquete_id) === paqueteId));

export const selectPaquetePorId = (paqueteId: number) =>
  createSelector(selectPaquetes, (paquetes) => paquetes.find((p) => p.id === paqueteId) ?? null);
