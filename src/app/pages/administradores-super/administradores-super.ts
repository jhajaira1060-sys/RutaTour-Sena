import { Component, OnInit, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { ConfirmarDialogo } from '../../shared/confirmar-dialogo/confirmar-dialogo';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import {
  alternarSuspensionAdministrador,
  cargarAdministradores,
  eliminarAdministrador,
  filtrarPorAgencia
} from '../../store/administradores-super/administradores-super.actions';
import * as sel from '../../store/administradores-super/administradores-super.selectors';
import { AdministradorSuper } from './administradores-super.service';
import { AdminForm } from './admin-form/admin-form';

/** Tabla de administradores del Súper Admin. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-administradores-super',
  imports: [RouterLink, PageHeader, EstadoVacio, Paginador, ConfirmarDialogo, AdminForm],
  templateUrl: './administradores-super.html',
  styleUrl: './administradores-super.css'
})
export class AdministradoresSuper implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  contexto = inject(AgenciaContexto);

  todos = this.store.selectSignal(sel.selectAdministradores);
  deLaAgencia = this.store.selectSignal(sel.selectAdministradoresDeAgencia);
  filtrados = this.store.selectSignal(sel.selectAdministradoresFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectAdministradoresDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoAdministradores);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaAdministradores);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionAdministradores);
  agencias = this.store.selectSignal(sel.selectAgenciasAdmin);
  nombresAgencia = this.store.selectSignal(sel.selectNombresAgenciaAdmin);
  filtroAgenciaId = this.store.selectSignal(sel.selectFiltroAgenciaId);

  /** ?agencia=ID de la dirección (la pone el botón "Ver administradores" de Agencias). */
  private agenciaDeLaRuta = toSignal(this.route.queryParamMap);

  formAbierto = false;
  adminEnEdicion: AdministradorSuper | null = null;
  adminPorEliminar: AdministradorSuper | null = null;

  constructor() {
    // Cada vez que cambia ?agencia= se actualiza el filtro del store.
    effect(() => {
      const crudo = this.agenciaDeLaRuta()?.get('agencia');
      // Dentro del detalle de una agencia manda esa agencia; si no, ?agencia= de la dirección.
      const id = this.contexto.id() ?? (crudo ? Number(crudo) : NaN);
      this.store.dispatch(filtrarPorAgencia({ agenciaId: Number.isFinite(id) ? id : null }));
      this.store.dispatch(irAPagina({ pagina: 1 }));
    });
  }

  ngOnInit(): void {
    this.store.dispatch(cargarAdministradores());
  }

  reintentar(): void {
    this.store.dispatch(cargarAdministradores());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  abrirNuevo(): void {
    this.adminEnEdicion = null;
    this.formAbierto = true;
  }

  abrirEditar(admin: AdministradorSuper): void {
    this.adminEnEdicion = admin;
    this.formAbierto = true;
  }

  alGuardar(): void {
    this.cerrarForm();
    this.store.dispatch(cargarAdministradores());
  }

  cerrarForm(): void {
    this.formAbierto = false;
    this.adminEnEdicion = null;
  }

  eliminar(): void {
    if (this.adminPorEliminar) {
      this.store.dispatch(eliminarAdministrador({ admin: this.adminPorEliminar }));
    }
    this.adminPorEliminar = null;
  }

  /** La suspensión se guarda en el backend (usuario.activo). */
  estaSuspendido(admin: AdministradorSuper): boolean {
    return admin.activo === false;
  }

  alternarSuspension(admin: AdministradorSuper): void {
    this.store.dispatch(alternarSuspensionAdministrador({ admin }));
  }

  nombreAgencia(agenciaId: number | null | undefined): string {
    return agenciaId == null ? 'Sin agencia' : (this.nombresAgencia()[Number(agenciaId)] ?? 'Sin agencia');
  }
}
