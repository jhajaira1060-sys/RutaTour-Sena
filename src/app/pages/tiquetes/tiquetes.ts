import { Component, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { FiltroChips, OpcionFiltro } from '../../shared/filtro-chips/filtro-chips';
import { formatearFecha, formatearPrecio } from '../../shared/formato';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import { cargarTiquetes, filtrarTiquetes, filtrarTiquetesPorViaje } from '../../store/tiquetes/tiquetes.actions';
import * as sel from '../../store/tiquetes/tiquetes.selectors';
import { Tiquete } from './tiquetes.modelos';
import { TiqueteDetalle } from './tiquete-detalle/tiquete-detalle';

/** Tabla de tiquetes (pagos de paquetes). Los datos viven en el store de NgRx; aquí solo se muestran. */
@Component({
  selector: 'app-tiquetes',
  imports: [PageHeader, EstadoVacio, Paginador, FiltroChips, TiqueteDetalle],
  templateUrl: './tiquetes.html',
  styleUrl: './tiquetes.css'
})
export class Tiquetes implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  todos = this.store.selectSignal(sel.selectTiquetes);
  filtrados = this.store.selectSignal(sel.selectTiquetesFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectTiquetesDePagina);
  conteo = this.store.selectSignal(sel.selectConteoEstados);
  filtro = this.store.selectSignal(sel.selectFiltroEstado);
  viajes = this.store.selectSignal(sel.selectViajesDeTiquetes);
  filtroViaje = this.store.selectSignal(sel.selectFiltroViaje);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoTiquetes);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaTiquetes);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionTiquetes);

  /** Id del pago abierto en la ventana de detalle (se busca en el store para ver siempre el dato actualizado). */
  seleccionadoId: number | null = null;
  pagoEnlace: number | null = null;

  constructor() {
    this.route.queryParamMap.pipe(
      map((parametros) => Number(parametros.get('pago'))),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe((pago) => {
      this.pagoEnlace = Number.isSafeInteger(pago) && pago > 0 ? pago : null;
      this.seleccionadoId = this.pagoEnlace;
      if (this.pagoEnlace !== null) this.store.dispatch(cargarTiquetes());
    });
  }

  formatearFecha = formatearFecha;
  formatearPrecio = formatearPrecio;

  ngOnInit(): void {
    if (this.pagoEnlace === null) this.store.dispatch(cargarTiquetes());
  }

  cerrarDetalle(): void {
    this.seleccionadoId = null;
    if (this.pagoEnlace !== null) {
      void this.router.navigate([], {
        relativeTo: this.route, queryParams: { pago: null }, queryParamsHandling: 'merge', replaceUrl: true,
      });
    }
  }

  get opciones(): OpcionFiltro[] {
    const c = this.conteo();
    return [
      { valor: 'todos', etiqueta: 'Todos', total: c['todos'] ?? 0 },
      { valor: 'pendiente', etiqueta: 'Pendientes', total: c['pendiente'] ?? 0 },
      { valor: 'aprobado', etiqueta: 'Aprobados', total: c['aprobado'] ?? 0 },
      { valor: 'rechazado', etiqueta: 'Rechazados', total: c['rechazado'] ?? 0 }
    ];
  }

  get seleccionado(): Tiquete | null {
    return this.todos().find((t) => t.pago.id === this.seleccionadoId) ?? null;
  }

  reintentar(): void {
    this.store.dispatch(cargarTiquetes());
  }

  cambiarFiltro(estado: string): void {
    this.store.dispatch(filtrarTiquetes({ estado }));
    this.store.dispatch(irAPagina({ pagina: 1 }));
  }

  /** El select entrega texto: '' es "Todos los viajes". */
  cambiarViaje(valor: string): void {
    this.store.dispatch(filtrarTiquetesPorViaje({ viajeId: valor ? Number(valor) : null }));
    this.store.dispatch(irAPagina({ pagina: 1 }));
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }
}
