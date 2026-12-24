import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { TarjetaRegistro } from '../../shared/tarjeta-registro/tarjeta-registro';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarBuses } from '../../store/buses/buses.actions';
import * as sel from '../../store/buses/buses.selectors';
import { Bus } from './buses.modelos';
import { BusForm } from './bus-form/bus-form';

/** Cuadrícula de buses. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-buses',
  imports: [PageHeader, EstadoVacio, Paginador, TarjetaRegistro, BusForm],
  templateUrl: './buses.html',
  styleUrl: './buses.css'
})
export class Buses implements OnInit {
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectBuses);
  filtrados = this.store.selectSignal(sel.selectBusesFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectBusesDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoBuses);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaBuses);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionBuses);
  nombresTipo = this.store.selectSignal(sel.selectNombresTipo);
  agencias = this.store.selectSignal(sel.selectAgenciasBuses);
  tiposBus = this.store.selectSignal(sel.selectTiposBus);

  formAbierto = false;

  ngOnInit(): void {
    this.store.dispatch(cargarBuses());
  }

  reintentar(): void {
    this.store.dispatch(cargarBuses());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarBuses());
  }

  /** Dato breve de la tarjeta: marca, modelo y tipo de bus. */
  dato(bus: Bus): string {
    const tipo = this.nombresTipo()[bus.tipo_bus_id];
    return [bus.marca, bus.modelo, tipo].filter(Boolean).join(' · ');
  }

  esActivo(bus: Bus): boolean {
    return String(bus.estado).toLowerCase() === 'activo';
  }
}
