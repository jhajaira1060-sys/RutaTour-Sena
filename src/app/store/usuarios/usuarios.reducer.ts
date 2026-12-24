import { createReducer, on } from '@ngrx/store';
import { Agencia, Rol, Usuario } from '../../pages/usuarios/usuarios.service';
import * as acciones from './usuarios.actions';

export interface UsuariosState {
  usuarios: Usuario[];
  roles: Rol[];
  agencias: Agencia[];
  cargando: boolean;
  errorCarga: string;
  errorAccion: string;
}

export const estadoInicialUsuarios: UsuariosState = {
  usuarios: [],
  roles: [],
  agencias: [],
  cargando: false,
  errorCarga: '',
  errorAccion: ''
};

export const usuariosReducer = createReducer(
  estadoInicialUsuarios,
  on(acciones.cargarUsuarios, (estado) => ({ ...estado, cargando: true, errorCarga: '', errorAccion: '' })),
  on(acciones.cargarUsuariosOk, (estado, { datos }) => ({ ...estado, ...datos, cargando: false, errorCarga: '' })),
  on(acciones.cargarUsuariosError, (estado, { mensaje }) => ({ ...estado, cargando: false, errorCarga: mensaje })),
  on(acciones.accionUsuarioError, (estado, { mensaje }) => ({ ...estado, errorAccion: mensaje }))
);
