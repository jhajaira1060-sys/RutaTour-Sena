import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { ConfirmarDialogo } from '../../shared/confirmar-dialogo/confirmar-dialogo';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { alternarSuspension, cargarUsuarios, eliminarUsuario } from '../../store/usuarios/usuarios.actions';
import * as sel from '../../store/usuarios/usuarios.selectors';
import { Usuario } from './usuarios.service';
import { UsuarioForm } from './usuario-form/usuario-form';

/** Tabla de usuarios. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-usuarios',
  imports: [PageHeader, EstadoVacio, Paginador, ConfirmarDialogo, UsuarioForm],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css'
})
export class Usuarios implements OnInit {
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectUsuarios);
  filtrados = this.store.selectSignal(sel.selectUsuariosFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectUsuariosDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoUsuarios);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaUsuarios);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionUsuarios);
  agencias = this.store.selectSignal(sel.selectAgencias);

  formAbierto = false;
  usuarioEnEdicion: Usuario | null = null;
  usuarioPorEliminar: Usuario | null = null;

  ngOnInit(): void {
    this.store.dispatch(cargarUsuarios());
  }

  reintentar(): void {
    this.store.dispatch(cargarUsuarios());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  abrirNuevo(): void {
    this.usuarioEnEdicion = null;
    this.formAbierto = true;
  }

  abrirEditar(usuario: Usuario): void {
    this.usuarioEnEdicion = usuario;
    this.formAbierto = true;
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.usuarioEnEdicion = null;
    this.store.dispatch(cargarUsuarios());
  }

  cerrarForm(): void {
    this.formAbierto = false;
    this.usuarioEnEdicion = null;
  }

  eliminar(): void {
    if (this.usuarioPorEliminar) {
      this.store.dispatch(eliminarUsuario({ usuario: this.usuarioPorEliminar }));
    }
    this.usuarioPorEliminar = null;
  }

  alternarSuspension(usuario: Usuario): void {
    this.store.dispatch(alternarSuspension({ usuario }));
  }

  /** La suspensión se guarda en el backend (usuario.activo). */
  estaSuspendido(usuario: Usuario): boolean {
    return usuario.activo === false;
  }
}
