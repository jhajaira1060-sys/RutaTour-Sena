import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { TarjetaRegistro } from '../../shared/tarjeta-registro/tarjeta-registro';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarConductores } from '../../store/conductores/conductores.actions';
import * as sel from '../../store/conductores/conductores.selectors';
import { Conductor, estaSuspendido, iniciales } from './conductores.modelos';
import { ConductorForm } from './conductor-form/conductor-form';

/** Cuadrícula de conductores. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-conductores',
  imports: [PageHeader, EstadoVacio, Paginador, TarjetaRegistro, ConductorForm],
  templateUrl: './conductores.html',
  styleUrl: './conductores.css'
})
export class Conductores implements OnInit {
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectConductores);
  filtrados = this.store.selectSignal(sel.selectConductoresFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectConductoresDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoConductores);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaConductores);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionConductores);
  busDe = this.store.selectSignal(sel.selectBusPorConductor);

  formAbierto = false;

  ngOnInit(): void {
    this.store.dispatch(cargarConductores());
  }

  reintentar(): void {
    this.store.dispatch(cargarConductores());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarConductores());
  }

  iniciales(conductor: Conductor): string {
    return iniciales(conductor.nombre_completo);
  }

  /** Dato breve de la tarjeta: el bus asignado. */
  dato(conductor: Conductor): string {
    return this.busDe()[conductor.id] ?? 'Sin bus';
  }

  estado(conductor: Conductor): string {
    return estaSuspendido(conductor) ? 'suspendido' : 'activo';
  }

  esActivo(conductor: Conductor): boolean {
    return !estaSuspendido(conductor);
  }
}
