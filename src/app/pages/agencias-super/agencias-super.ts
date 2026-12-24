import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { ConfirmarDialogo } from '../../shared/confirmar-dialogo/confirmar-dialogo';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarAgencias, eliminarAgencia } from '../../store/agencias-super/agencias-super.actions';
import * as sel from '../../store/agencias-super/agencias-super.selectors';
import { AgenciaSuper } from './agencias-super.service';
import { AgenciaForm } from './agencia-form/agencia-form';

/** Tabla de agencias del Súper Admin. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-agencias-super',
  imports: [PageHeader, EstadoVacio, Paginador, ConfirmarDialogo, AgenciaForm],
  templateUrl: './agencias-super.html',
  styleUrl: './agencias-super.css'
})
export class AgenciasSuper implements OnInit {
  private store = inject(Store);
  private router = inject(Router);

  todos = this.store.selectSignal(sel.selectAgencias);
  filtrados = this.store.selectSignal(sel.selectAgenciasFiltradas);
  deLaPagina = this.store.selectSignal(sel.selectAgenciasDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoAgencias);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaAgencias);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionAgencias);

  formAbierto = false;
  agenciaEnEdicion: AgenciaSuper | null = null;
  agenciaPorEliminar: AgenciaSuper | null = null;

  ngOnInit(): void {
    this.store.dispatch(cargarAgencias());
  }

  reintentar(): void {
    this.store.dispatch(cargarAgencias());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  abrirNueva(): void {
    this.agenciaEnEdicion = null;
    this.formAbierto = true;
  }

  abrirEditar(agencia: AgenciaSuper): void {
    this.agenciaEnEdicion = agencia;
    this.formAbierto = true;
  }

  alGuardar(): void {
    this.cerrarForm();
    this.store.dispatch(cargarAgencias());
  }

  cerrarForm(): void {
    this.formAbierto = false;
    this.agenciaEnEdicion = null;
  }

  eliminar(): void {
    if (this.agenciaPorEliminar) {
      this.store.dispatch(eliminarAgencia({ agencia: this.agenciaPorEliminar }));
    }
    this.agenciaPorEliminar = null;
  }

  verDetalle(agencia: AgenciaSuper): void {
    this.router.navigate(['/super/agencias-super', agencia.id]);
  }

  verAdministradores(agencia: AgenciaSuper): void {
    this.router.navigate(['/super/administradores-super'], { queryParams: { agencia: agencia.id } });
  }
}
