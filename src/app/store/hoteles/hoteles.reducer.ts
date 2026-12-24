import { createReducer, on } from '@ngrx/store';
import { DestinoBasico, Hotel } from '../../pages/hoteles/hoteles.modelos';
import * as acciones from './hoteles.actions';

export interface HotelesState {
  hoteles: Hotel[];
  destinos: DestinoBasico[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialHoteles: HotelesState = {
  hoteles: [],
  destinos: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const hotelesReducer = createReducer(
  estadoInicialHoteles,
  on(acciones.cargarHoteles, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarHotelesOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarHotelesError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionHotelError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
