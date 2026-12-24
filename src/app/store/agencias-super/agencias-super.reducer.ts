import { createReducer, on } from '@ngrx/store';
import { AgenciaSuper } from '../../pages/agencias-super/agencias-super.service';
import * as acciones from './agencias-super.actions';

export interface AgenciasSuperState {
  agencias: AgenciaSuper[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialAgencias: AgenciasSuperState = {
  agencias: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const agenciasSuperReducer = createReducer(
  estadoInicialAgencias,
  on(acciones.cargarAgencias, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarAgenciasOk, (estado, { agencias }) => ({ ...estado, agencias, cargando: false, errorCarga: '' })),
  on(acciones.cargarAgenciasError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionAgenciaError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
