import { Component, OnInit, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { TarjetaRegistro } from '../../shared/tarjeta-registro/tarjeta-registro';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarDestinos } from '../../store/destinos/destinos.actions';
import * as sel from '../../store/destinos/destinos.selectors';
import { Destino, fotoDestino } from './destinos.modelos';
import { DestinoForm } from './destino-form/destino-form';

/** Cuadrícula de destinos. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-destinos',
  imports: [PageHeader, EstadoVacio, Paginador, TarjetaRegistro, DestinoForm],
  templateUrl: './destinos.html',
  styleUrl: './destinos.css'
})
export class Destinos implements OnInit {
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectDestinosLista);
  filtrados = this.store.selectSignal(sel.selectDestinosFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectDestinosDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoDestinos);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaDestinos);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionDestinos);
  hoteles = this.store.selectSignal(sel.selectNombresHoteles);
  imagenes = this.store.selectSignal(sel.selectImagenesDestinos);

  formAbierto = false;

  ngOnInit(): void {
    this.store.dispatch(cargarDestinos());
  }

  reintentar(): void {
    this.store.dispatch(cargarDestinos());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarDestinos());
  }

  foto(destino: Destino): string {
    return fotoDestino(destino, this.imagenes());
  }

  /** Dato breve de la tarjeta: departamento y cantidad de hoteles. */
  dato(destino: Destino): string {
    const n = this.hoteles()[destino.id]?.length ?? 0;
    return `${destino.departamento} · ${n} ${n === 1 ? 'hotel' : 'hoteles'}`;
  }
}
