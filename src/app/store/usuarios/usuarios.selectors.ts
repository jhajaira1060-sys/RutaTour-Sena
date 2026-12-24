import { createFeatureSelector, createSelector } from '@ngrx/store';
import { UsuariosState } from './usuarios.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { Usuario } from '../../pages/usuarios/usuarios.service';

export const selectUsuariosState = createFeatureSelector<UsuariosState>('usuarios');

export const selectUsuarios = createSelector(selectUsuariosState, (s) => s.usuarios);
export const selectRoles = createSelector(selectUsuariosState, (s) => s.roles);
export const selectAgencias = createSelector(selectUsuariosState, (s) => s.agencias);
export const selectCargandoUsuarios = createSelector(selectUsuariosState, (s) => s.cargando);
export const selectErrorCargaUsuarios = createSelector(selectUsuariosState, (s) => s.errorCarga);
export const selectErrorAccionUsuarios = createSelector(selectUsuariosState, (s) => s.errorAccion);

/** Nombre del rol por id: { [rolId]: 'Conductor' }. */
export const selectNombresRol = createSelector(selectRoles, (roles) => {
  const nombres: Record<number, string> = {};
  roles.forEach((r) => (nombres[r.id] = r.nombre));
  return nombres;
});

/** Nombre de la agencia por id: { [agenciaId]: 'Viajes Sol' }. */
export const selectNombresAgencia = createSelector(selectAgencias, (agencias) => {
  const nombres: Record<number, string> = {};
  agencias.forEach((a) => (nombres[a.id] = a.nombre));
  return nombres;
});

/** Usuarios que coinciden con el buscador (nombre, correo, documento, teléfono, rol, agencia y estado). */
export const selectUsuariosFiltrados = createSelector(
  selectUsuarios,
  selectNombresRol,
  selectNombresAgencia,
  selectBusquedaNormalizada,
  (usuarios, roles, agencias, busqueda): Usuario[] =>
    usuarios.filter((u) =>
      coincide(
        busqueda,
        u.nombre_completo,
        u.correo,
        u.tipo_documento,
        u.numero_documento,
        u.telefono,
        u.rol_id == null ? '' : roles[u.rol_id],
        u.agencia_id == null ? '' : agencias[u.agencia_id],
        u.activo === false ? 'suspendido' : 'activo'
      )
    )
);

export const selectUsuariosDePagina = createSelector(selectUsuariosFiltrados, selectPagina, (f, pagina) =>
  paginar(f, pagina)
);
