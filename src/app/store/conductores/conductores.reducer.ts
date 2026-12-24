import { createReducer, on } from '@ngrx/store';
import { Asignacion, BusBasico, Conductor, Viaje } from '../../pages/conductores/conductores.modelos';
import * as acciones from './conductores.actions';

export interface ConductoresState {
  conductores: Conductor[];
  buses: BusBasico[];
  asignaciones: Asignacion[];
  viajes: Viaje[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialConductores: ConductoresState = {
  conductores: [],
  buses: [],
  asignaciones: [],
  viajes: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const conductoresReducer = createReducer(
  estadoInicialConductores,
  on(acciones.cargarConductores, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarConductoresOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarConductoresError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionConductorError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
