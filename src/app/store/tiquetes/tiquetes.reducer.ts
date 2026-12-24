import { createReducer, on } from '@ngrx/store';
import { Pago, ReservaBasica } from '../../pages/tiquetes/tiquetes.modelos';
import * as acciones from './tiquetes.actions';

export interface TiquetesState {
  pagos: Pago[];
  reservas: ReservaBasica[];
  filtroEstado: string;
  filtroViaje: number | null;
  cargando: boolean;
  guardando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialTiquetes: TiquetesState = {
  pagos: [],
  reservas: [],
  filtroEstado: 'todos',
  filtroViaje: null,
  cargando: false,
  guardando: false,
  errorCarga: '',
  errorAccion: ''
};

export const tiquetesReducer = createReducer(
  estadoInicialTiquetes,
  on(acciones.cargarTiquetes, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarTiquetesOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarTiquetesError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.filtrarTiquetes, (estado, { estado: filtroEstado }) => ({ ...estado, filtroEstado })),
  on(acciones.filtrarTiquetesPorViaje, (estado, { viajeId }) => ({ ...estado, filtroViaje: viajeId })),
  on(acciones.cambiarEstadoPago, (estado) => ({ ...estado, guardando: true, errorAccion: '' })),
  on(acciones.cambiarEstadoPagoOk, (estado) => ({ ...estado, guardando: false })),
  on(acciones.accionTiqueteError, (estado, { mensaje }) => ({ ...estado, guardando: false, errorAccion: mensaje }))
);
