import { createReducer, on } from '@ngrx/store';
import { Destino, Hospedaje, ImagenDestino } from '../../pages/destinos/destinos.modelos';
import * as acciones from './destinos.actions';

export interface DestinosState {
  destinos: Destino[];
  hoteles: Hospedaje[];
  imagenes: ImagenDestino[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialDestinos: DestinosState = {
  destinos: [],
  hoteles: [],
  imagenes: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const destinosReducer = createReducer(
  estadoInicialDestinos,
  on(acciones.cargarDestinos, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarDestinosOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarDestinosError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionDestinoError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
