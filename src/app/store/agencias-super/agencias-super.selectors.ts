import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AgenciasSuperState } from './agencias-super.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { AgenciaSuper } from '../../pages/agencias-super/agencias-super.service';

export const selectAgenciasSuperState = createFeatureSelector<AgenciasSuperState>('agenciasSuper');

export const selectAgencias = createSelector(selectAgenciasSuperState, (s) => s.agencias);
export const selectCargandoAgencias = createSelector(selectAgenciasSuperState, (s) => s.cargando);
export const selectErrorCargaAgencias = createSelector(selectAgenciasSuperState, (s) => s.errorCarga);
export const selectErrorAccionAgencias = createSelector(selectAgenciasSuperState, (s) => s.errorAccion);

/** Agencias que coinciden con el buscador (nombre, NIT, correo, teléfono y dirección). */
export const selectAgenciasFiltradas = createSelector(
  selectAgencias,
  selectBusquedaNormalizada,
  (agencias, busqueda): AgenciaSuper[] =>
    agencias.filter((a) => coincide(busqueda, a.nombre, a.nit, a.correo, a.telefono, a.direccion))
);

export const selectAgenciasDePagina = createSelector(selectAgenciasFiltradas, selectPagina, (f, pagina) =>
  paginar(f, pagina)
);
