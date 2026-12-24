import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { FiltroChips, OpcionFiltro } from '../../shared/filtro-chips/filtro-chips';
import { PERIODOS, formatoPesos } from '../landing/planes.datos';
import { EstadoSolicitud, MembresiaStore, SolicitudPlan, fechaLarga } from './membresia.store';

@Component({
  selector: 'app-comprobantes-super',
  imports: [FormsModule, PageHeader, EstadoVacio, FiltroChips],
  templateUrl: './comprobantes-super.html',
  styleUrl: './comprobantes-super.css',
})
export class ComprobantesSuper {
  protected readonly store = inject(MembresiaStore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));

  filtro = signal<EstadoSolicitud | 'todos'>('validando');
  abierta = signal<SolicitudPlan | null>(null);
  rechazando = signal(false);
  motivo = '';
  aviso = signal('');
  errorRevision = signal('');
  revisando = signal(false);
  cargando = signal(false);
  errorCarga = signal('');

  constructor() {
    if (this.navegador) {
      this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
        void this.cargar(params.get('solicitud'));
      });
    }
  }

  async cargar(id = this.route.snapshot.queryParamMap.get('solicitud')): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set('');
    try {
      await this.store.cargarRemotas();
      if (this.route.snapshot.queryParamMap.get('solicitud') !== id || !id) return;
      const solicitud = this.store.solicitudes().find((item) => String(item.id) === id);
      if (solicitud) this.ver(solicitud);
      else this.errorCarga.set('El comprobante ya no está disponible.');
    } catch {
      this.errorCarga.set('No se pudieron cargar los comprobantes.');
    } finally {
      this.cargando.set(false);
    }
  }

  opciones = computed<OpcionFiltro[]>(() => {
    const lista = this.store.solicitudes();
    const total = (estado: EstadoSolicitud) => lista.filter((solicitud) => solicitud.estado === estado).length;
    return [
      { valor: 'validando', etiqueta: 'Validando', total: total('validando') },
      { valor: 'aprobado', etiqueta: 'Aprobados', total: total('aprobado') },
      { valor: 'rechazado', etiqueta: 'Rechazados', total: total('rechazado') },
      { valor: 'todos', etiqueta: 'Todos', total: lista.length },
    ];
  });

  visibles = computed(() => {
    const filtro = this.filtro();
    return this.store.solicitudes().filter((solicitud) => filtro === 'todos' || solicitud.estado === filtro);
  });

  cambiarFiltro(valor: string): void {
    this.filtro.set(valor as EstadoSolicitud | 'todos');
  }

  precio(solicitud: SolicitudPlan): string {
    return formatoPesos(solicitud.precio);
  }

  periodo(solicitud: SolicitudPlan): string {
    return PERIODOS.find((p) => p.id === solicitud.periodo)?.nombre ?? solicitud.periodo;
  }

  fecha(iso: string | null): string {
    return fechaLarga(iso);
  }

  enviada(iso: string): string {
    return new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  }

  ver(solicitud: SolicitudPlan): void {
    this.errorRevision.set('');
    this.abierta.set(solicitud);
    this.rechazando.set(false);
    this.motivo = '';
    this.aviso.set('');
  }

  cerrar(): void {
    if (this.revisando()) return;
    this.abierta.set(null);
    if (this.route.snapshot.queryParamMap.has('solicitud')) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { solicitud: null },
        queryParamsHandling: 'merge', replaceUrl: true });
    }
    this.rechazando.set(false);
    this.motivo = '';
  }

  aprobar(): void {
    void this.decidir('aprobado');
  }

  rechazar(): void {
    if (this.motivo.trim()) void this.decidir('rechazado');
  }

  private async decidir(estado: 'aprobado' | 'rechazado'): Promise<void> {
    const solicitud = this.abierta();
    if (!solicitud || this.revisando()) return;
    this.revisando.set(true);
    this.errorRevision.set('');
    try {
      if (/^\d+$/.test(solicitud.id)) {
        await this.store.decidirRemota(solicitud.id, estado, this.motivo.trim());
      } else if (estado === 'aprobado') {
        this.store.aprobar(solicitud.id);
      } else {
        this.store.rechazar(solicitud.id, this.motivo);
      }
      this.aviso.set(estado === 'aprobado'
        ? `Aprobaste el comprobante de ${solicitud.agencia}.`
        : `Rechazaste el comprobante de ${solicitud.agencia}.`);
      this.revisando.set(false);
      this.cerrar();
    } catch (error) {
      const respuesta = error as { status?: number; error?: { message?: string } };
      this.errorRevision.set(respuesta.error?.message || 'No se pudo guardar la decisión.');
      if (respuesta.status === 409) {
        await this.store.cargarRemotas().then(() => {
          const actual = this.store.solicitudes().find((item) => item.id === solicitud.id);
          if (actual) {
            this.abierta.set(actual);
            this.rechazando.set(false);
          }
        }).catch(() => undefined);
      }
    } finally {
      this.revisando.set(false);
    }
  }
}
