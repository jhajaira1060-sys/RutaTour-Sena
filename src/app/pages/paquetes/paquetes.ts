import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { TarjetaRegistro } from '../../shared/tarjeta-registro/tarjeta-registro';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarPaquetes } from '../../store/paquetes/paquetes.actions';
import * as sel from '../../store/paquetes/paquetes.selectors';
import { Paquete, estaSuspendido, urlImagen, etiquetaEstado } from './paquetes.modelos';
import { PaqueteForm } from './paquete-form/paquete-form';

/** Cuadrícula de paquetes. Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-paquetes',
  imports: [PageHeader, EstadoVacio, Paginador, TarjetaRegistro, PaqueteForm],
  templateUrl: './paquetes.html',
  styleUrl: './paquetes.css'
})
export class Paquetes implements OnInit {
  etiquetaEstado = etiquetaEstado;
  private store = inject(Store);

  todos = this.store.selectSignal(sel.selectPaquetes);
  filtrados = this.store.selectSignal(sel.selectPaquetesFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectPaquetesDePagina);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoPaquetes);
  errorCarga = this.store.selectSignal(sel.selectErrorCarga);
  errorAccion = this.store.selectSignal(sel.selectErrorAccion);
  cantidades = this.store.selectSignal(sel.selectCantidadDestinos);
  destinos = this.store.selectSignal(sel.selectDestinos);
  agencias = this.store.selectSignal(sel.selectAgencias);
  relaciones = this.store.selectSignal(sel.selectRelaciones);
  imagenes = this.store.selectSignal(sel.selectImagenes);

  formAbierto = false;
  aviso = '';

  ngOnInit(): void {
    this.store.dispatch(cargarPaquetes());
  }

  reintentar(): void {
    this.store.dispatch(cargarPaquetes());
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  alGuardar(aviso: string): void {
    this.formAbierto = false;
    this.aviso = aviso;
    this.store.dispatch(cargarPaquetes());
  }

  imagen(paquete: Paquete): string {
    return urlImagen(paquete);
  }

  /** Dato breve de la tarjeta: precio y cantidad de destinos. */
  dato(paquete: Paquete): string {
    const precio = Number(paquete.precio);
    const textoPrecio = paquete.precio && !isNaN(precio) ? `$ ${precio.toLocaleString('es-CO')}` : 'Sin precio';
    const n = this.cantidades()[paquete.id] ?? 0;
    return `${textoPrecio} · ${n} ${n === 1 ? 'destino' : 'destinos'}`;
  }

  esActivo(paquete: Paquete): boolean {
    return String(paquete.estado).toLowerCase() === 'activo';
  }

  suspendido(paquete: Paquete): boolean {
    return estaSuspendido(paquete);
  }
}
