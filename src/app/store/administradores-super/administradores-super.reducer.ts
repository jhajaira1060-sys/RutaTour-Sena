import { createReducer, on } from '@ngrx/store';
import { AdministradorSuper, AgenciaOpcionSuper } from '../../pages/administradores-super/administradores-super.service';
import * as acciones from './administradores-super.actions';

export interface AdministradoresSuperState {
  administradores: AdministradorSuper[];
  agencias: AgenciaOpcionSuper[];
  filtroAgenciaId: number | null;
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialAdministradores: AdministradoresSuperState = {
  administradores: [],
  agencias: [],
  filtroAgenciaId: null,
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const administradoresSuperReducer = createReducer(
  estadoInicialAdministradores,
  on(acciones.cargarAdministradores, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarAdministradoresOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarAdministradoresError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.filtrarPorAgencia, (estado, { agenciaId }) => ({ ...estado, filtroAgenciaId: agenciaId })),
  on(acciones.accionAdministradorError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
