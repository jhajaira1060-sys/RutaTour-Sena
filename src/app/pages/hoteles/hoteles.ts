import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { TarjetaRegistro } from '../../shared/tarjeta-registro/tarjeta-registro';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { mediaUrl } from '../../api';
import { cargarHoteles } from '../../store/hoteles/hoteles.actions';
import * as sel from '../../store/hoteles/hoteles.selectors';
import { Hotel } from './hoteles.modelos';
import { HotelForm } from './hotel-form/hotel-form';

/** Cuadrícula de hoteles. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-hoteles',
  imports: [PageHeader, EstadoVacio, Paginador, TarjetaRegistro, HotelForm],
  templateUrl: './hoteles.html',
  styleUrl: './hoteles.css'
})
export class Hoteles implements OnInit {
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectHoteles);
  filtrados = this.store.selectSignal(sel.selectHotelesFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectHotelesDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoHoteles);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaHoteles);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionHoteles);
  nombresDestino = this.store.selectSignal(sel.selectNombresDestino);
  destinos = this.store.selectSignal(sel.selectDestinosHoteles);

  formAbierto = false;

  ngOnInit(): void {
    this.store.dispatch(cargarHoteles());
  }

  reintentar(): void {
    this.store.dispatch(cargarHoteles());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarHoteles());
  }

  /** Dato breve de la tarjeta: el destino donde está el hotel. */
  dato(hotel: Hotel): string {
    return this.nombresDestino()[hotel.destino_id] ?? 'Destino no encontrado';
  }

  /** Foto de la tarjeta. Si no hay, la tarjeta muestra el icono. */
  foto(hotel: Hotel): string {
    return mediaUrl(hotel.imagen);
  }
}
