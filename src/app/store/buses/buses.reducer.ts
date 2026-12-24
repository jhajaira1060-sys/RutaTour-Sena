import { createReducer, on } from '@ngrx/store';
import { Agencia, Bus, PaqueteBasico, TipoBus } from '../../pages/buses/buses.modelos';
import * as acciones from './buses.actions';

export interface BusesState {
  buses: Bus[];
  agencias: Agencia[];
  tiposBus: TipoBus[];
  paquetes: PaqueteBasico[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialBuses: BusesState = {
  buses: [],
  agencias: [],
  tiposBus: [],
  paquetes: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const busesReducer = createReducer(
  estadoInicialBuses,
  on(acciones.cargarBuses, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarBusesOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarBusesError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionBusError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
