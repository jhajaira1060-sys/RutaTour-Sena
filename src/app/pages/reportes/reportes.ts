import { Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { Paginador } from '../../shared/paginador/paginador';
import { FiltroChips, OpcionFiltro } from '../../shared/filtro-chips/filtro-chips';
import { formatearFecha } from '../../shared/formato';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { irAPagina } from '../../store/ui/ui.actions';
import { selectPagina } from '../../store/ui/ui.selectors';
import {
  cargarReportes, filtrarAgencia, filtrarEstado, filtrarReportes, marcarNovedad, verNovedad
} from '../../store/reportes/reportes.actions';
import * as sel from '../../store/reportes/reportes.selectors';
import { ETIQUETA_CATEGORIA, FiltroEstado, Reporte } from './reportes.modelos';

/**
 * Novedades, quejas o incidentes reportados (accidentes, imprevistos...).
 * Administrador (/admin/reportes): las de su agencia. Súper Admin (/super/novedades, RUT-86): las de todas,
 * con la agencia que las reportó. Ambos pueden abrir el detalle y marcarlas como atendidas.
 */
@Component({
  selector: 'app-reportes',
  imports: [PageHeader, EstadoVacio, Paginador, FiltroChips],
  templateUrl: './reportes.html',
  styleUrl: './reportes.css'
})
export class Reportes implements OnInit {
  private store = inject(Store);
  private auth = inject(AuthService);

  /** El Súper Admin ve la columna y el filtro de agencia. El backend decide qué novedades llegan. */
  readonly esSuper = this.auth.getSesion().rolId === 1;

  todos = this.store.selectSignal(sel.selectReportes);
  filtrados = this.store.selectSignal(sel.selectReportesFiltrados);
  deLaPagina = this.store.selectSignal(sel.selectReportesDePagina);
  conteo = this.store.selectSignal(sel.selectConteoCategorias);
  conteoEstados = this.store.selectSignal(sel.selectConteoEstados);
  filtro = this.store.selectSignal(sel.selectFiltroCategoria);
  filtroEstado = this.store.selectSignal(sel.selectFiltroEstado);
  filtroAgencia = this.store.selectSignal(sel.selectFiltroAgencia);
  agencias = this.store.selectSignal(sel.selectAgenciasDeReportes);
  seleccionado = this.store.selectSignal(sel.selectReporteSeleccionado);
  marcandoId = this.store.selectSignal(sel.selectMarcandoId);
  pagina = this.store.selectSignal(selectPagina);
  cargando = this.store.selectSignal(sel.selectCargandoReportes);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaReportes);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionReportes);

  formatearFecha = formatearFecha;
  etiqueta = ETIQUETA_CATEGORIA;

  ngOnInit(): void {
    this.store.dispatch(cargarReportes());
  }

  get titulo(): string {
    return this.esSuper ? 'Novedades de las agencias' : 'Reportes';
  }

  get descripcion(): string {
    return this.esSuper
      ? 'Novedades, quejas e incidentes que reportan todas las agencias. Abre una para ver su detalle y márcala como atendida.'
      : 'Novedades que reportan los conductores durante los viajes: accidentes, imprevistos y más.';
  }

  get opciones(): OpcionFiltro[] {
    const c = this.conteo();
    return [
      { valor: 'todos', etiqueta: 'Todos', total: c.todos },
      { valor: 'accidente', etiqueta: 'Accidentes (graves)', total: c.accidente },
      { valor: 'imprevisto', etiqueta: 'Imprevistos', total: c.imprevisto },
      { valor: 'otro', etiqueta: 'Otras novedades', total: c.otro }
    ];
  }

  get opcionesEstado(): OpcionFiltro[] {
    const c = this.conteoEstados();
    return [
      { valor: 'todos', etiqueta: 'Todas', total: c.todos },
      { valor: 'pendiente', etiqueta: 'Pendientes', total: c.pendiente },
      { valor: 'atendida', etiqueta: 'Atendidas', total: c.atendida }
    ];
  }

  reintentar(): void {
    this.store.dispatch(cargarReportes());
  }

  cambiarFiltro(categoria: string): void {
    this.store.dispatch(filtrarReportes({ categoria }));
    this.store.dispatch(irAPagina({ pagina: 1 }));
  }

  cambiarEstado(estado: string): void {
    this.store.dispatch(filtrarEstado({ estado: estado as FiltroEstado }));
    this.store.dispatch(irAPagina({ pagina: 1 }));
  }

  cambiarAgencia(valor: string): void {
    this.store.dispatch(filtrarAgencia({ agenciaId: valor ? Number(valor) : null }));
    this.store.dispatch(irAPagina({ pagina: 1 }));
  }

  cambiarPagina(pagina: number): void {
    this.store.dispatch(irAPagina({ pagina }));
  }

  abrir(r: Reporte): void {
    this.store.dispatch(verNovedad({ id: r.novedad.id }));
  }

  cerrarDetalle(): void {
    this.store.dispatch(verNovedad({ id: null }));
  }

  /** Atendida ↔ pendiente. El estado nuevo es el que devuelve la API. */
  alternar(r: Reporte): void {
    this.store.dispatch(marcarNovedad({ id: r.novedad.id, resuelta: !r.novedad.resuelta }));
  }
}
