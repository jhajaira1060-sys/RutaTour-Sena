import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AdministradoresSuperState } from './administradores-super.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { AdministradorSuper } from '../../pages/administradores-super/administradores-super.service';

export const selectAdministradoresState = createFeatureSelector<AdministradoresSuperState>('administradoresSuper');

export const selectAdministradores = createSelector(selectAdministradoresState, (s) => s.administradores);
export const selectAgenciasAdmin = createSelector(selectAdministradoresState, (s) => s.agencias);
export const selectFiltroAgenciaId = createSelector(selectAdministradoresState, (s) => s.filtroAgenciaId);
export const selectCargandoAdministradores = createSelector(selectAdministradoresState, (s) => s.cargando);
export const selectErrorCargaAdministradores = createSelector(selectAdministradoresState, (s) => s.errorCarga);
export const selectErrorAccionAdministradores = createSelector(selectAdministradoresState, (s) => s.errorAccion);

/** Nombre de la agencia por id: { [agenciaId]: 'Viajes Sol' }. */
export const selectNombresAgenciaAdmin = createSelector(selectAgenciasAdmin, (agencias) => {
  const nombres: Record<number, string> = {};
  agencias.forEach((a) => (nombres[a.id] = a.nombre));
  return nombres;
});

/** Administradores de la agencia elegida en el enlace (o todos). */
export const selectAdministradoresDeAgencia = createSelector(
  selectAdministradores,
  selectFiltroAgenciaId,
  (administradores, agenciaId): AdministradorSuper[] =>
    agenciaId == null ? administradores : administradores.filter((a) => Number(a.agencia_id) === agenciaId)
);

/** Los anteriores que además coinciden con el buscador (nombre, correo, documento, teléfono y agencia). */
export const selectAdministradoresFiltrados = createSelector(
  selectAdministradoresDeAgencia,
  selectNombresAgenciaAdmin,
  selectBusquedaNormalizada,
  (administradores, agencias, busqueda): AdministradorSuper[] =>
    administradores.filter((a) =>
      coincide(
        busqueda,
        a.nombre_completo,
        a.correo,
        a.tipo_documento,
        a.numero_documento,
        a.telefono,
        a.agencia_id == null ? '' : agencias[Number(a.agencia_id)]
      )
    )
);

export const selectAdministradoresDePagina = createSelector(selectAdministradoresFiltrados, selectPagina, (f, pagina) =>
  paginar(f, pagina)
);
