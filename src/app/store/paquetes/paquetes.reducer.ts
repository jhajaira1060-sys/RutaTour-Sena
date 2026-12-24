import { createReducer, on } from '@ngrx/store';
import { Agencia, Destino, ImagenDestino, Paquete, PaqueteDestino, Ruta } from '../../pages/paquetes/paquetes.modelos';
import * as acciones from './paquetes.actions';

export interface PaquetesState {
  paquetes: Paquete[];
  destinos: Destino[];
  agencias: Agencia[];
  relaciones: PaqueteDestino[];
  rutas: Ruta[];
  errorRutas: boolean;
  imagenes: ImagenDestino[];
  cargando: boolean;
  /** Error al cargar la lista (se muestra en lugar de la cuadrícula). */
  errorCarga: string;
  /** Error de una acción puntual (suspender, eliminar). */
  errorAccion: string;
}

export const estadoInicialPaquetes: PaquetesState = {
  paquetes: [],
  destinos: [],
  agencias: [],
  relaciones: [],
  rutas: [],
  errorRutas: false,
  imagenes: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const paquetesReducer = createReducer(
  estadoInicialPaquetes,
  on(acciones.cargarPaquetes, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarPaquetesOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarPaquetesError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionPaqueteError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje })),
  on(acciones.limpiarErrorPaquetes, (estado) => ({ ...estado, errorAccion: '' }))
);
