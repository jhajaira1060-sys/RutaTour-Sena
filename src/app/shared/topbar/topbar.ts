import { Component, DestroyRef, ElementRef, EventEmitter, HostListener, Output, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { EMPTY, Subject, catchError, exhaustMap, filter, forkJoin, merge, timer } from 'rxjs';
import { API_URL } from '../../api';
import { buscar, cambiarModulo } from '../../store/ui/ui.actions';
import { selectBusqueda } from '../../store/ui/ui.selectors';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { PanelMotionService } from '../panel-motion/panel-motion.service';
import { MembresiaStore, SolicitudPlan, avisosPorVencer, fechaLarga } from '../../pages/membresia/membresia.store';

/**
 * Módulos cuya página ya está conectada a la barra de búsqueda (módulo -> texto de ayuda).
 * La barra solo aparece en estos módulos, para no mostrar un buscador que no hace nada.
 * Cada etapa agrega su módulo aquí cuando termina. Ejemplo:
 *   paquetes: 'Buscar paquetes...'
 */
export const BUSQUEDA_POR_MODULO: Record<string, string> = {
  paquetes: 'Buscar paquetes...',
  buses: 'Buscar buses...',
  conductores: 'Buscar conductores...',
  hoteles: 'Buscar hoteles...',
  destinos: 'Buscar destinos...',
  usuarios: 'Buscar usuarios...',
  tiquetes: 'Buscar tiquetes...',
  reportes: 'Buscar reportes...',
  'agencias-super': 'Buscar agencias...',
  'administradores-super': 'Buscar administradores...'
};

/** Aviso que devuelve GET /notificaciones/. */
interface AvisoServidor {
  id: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  referencia_id: number | null;
}

/** "/admin/paquetes/5?x=1" -> "paquetes". Devuelve null fuera de los paneles. */
export function moduloDeUrl(url: string): string | null {
  const ruta = url.split(/[?#]/)[0];
  const segmentos = ruta.split('/').filter(Boolean);
  if (segmentos.length < 2 || (segmentos[0] !== 'admin' && segmentos[0] !== 'super')) {
    return null;
  }
  // /super/agencias-super/5/buses/3 -> "buses": dentro del detalle manda la pestaña abierta.
  if (segmentos[1] === 'agencias-super' && segmentos.length > 3) {
    return segmentos[3] === 'administradores' ? 'administradores-super' : segmentos[3];
  }
  return segmentos[1];
}

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css'
})
export class Topbar {
  protected readonly panelMotion = inject(PanelMotionService);
  private membresias = inject(MembresiaStore);
  private auth = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private recargarNotificaciones = new Subject<void>();
  private raiz = inject(ElementRef<HTMLElement>);
  private readonly agenciaId = String(this.auth.getSesion().agenciaId ?? 0);

  /** Se emite al pulsar el botón de menú (solo visible en pantallas pequeñas). */
  @Output() menuClick = new EventEmitter<void>();

  placeholder = signal<string | null>(null);
  busqueda: Signal<string>;
  esSuper = signal(false);
  avisosAbiertos = signal(false);
  notificaciones = signal<AvisoServidor[]>([]);
  noLeidas = signal(0);
  errorNotificaciones = signal(false);
  /** Super (1) recibe el comprobante por revisar. Admin (2) recibe el resultado y el resto de avisos. */
  readonly usaNotificaciones = [1, 2].includes(this.auth.getSesion().rolId ?? 0);
  avisos = computed(() => avisosPorVencer(
    this.membresias.solicitudes(),
    this.esSuper() ? undefined : this.agenciaId,
  ));

  constructor(private store: Store) {
    this.busqueda = this.store.selectSignal(selectBusqueda);
    this.actualizarModulo(this.router.url);
    this.router.events
      .pipe(
        filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((evento) => this.actualizarModulo(evento.urlAfterRedirects));

    if (this.usaNotificaciones) {
      this.membresias.limpiarRemotas();
      this.destroyRef.onDestroy(() => this.membresias.limpiarRemotas());
      void this.membresias.cargarRemotas().catch(() => undefined);
      merge(timer(0, 30_000), this.recargarNotificaciones).pipe(
        exhaustMap(() => forkJoin({
          pagina: this.http.get<{ results: AvisoServidor[] }>(
            `${API_URL}/notificaciones/`, { params: { page: 1, page_size: 10 } },
          ),
          noLeidas: this.http.get<{ count: number }>(`${API_URL}/notificaciones/no-leidas/count/`),
        }).pipe(catchError(() => {
          this.errorNotificaciones.set(true);
          return EMPTY;
        }))),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe(({ pagina, noLeidas }) => {
        this.errorNotificaciones.set(false);
        this.notificaciones.set(pagina.results ?? []);
        this.noLeidas.set(noLeidas.count);
      });
    }
  }

  @HostListener('document:click', ['$event'])
  cerrarSiEsAfuera(evento: MouseEvent): void {
    if (!this.raiz.nativeElement.contains(evento.target as Node)) this.avisosAbiertos.set(false);
  }

  alternarAvisos(): void {
    this.avisosAbiertos.update((abierto) => !abierto);
    if (this.avisosAbiertos()) this.recargarNotificaciones.next();
  }

  abrirAviso(aviso: AvisoServidor): void {
    this.marcarLeida(aviso);
    this.avisosAbiertos.set(false);
    const id = aviso.referencia_id;
    if (aviso.tipo === 'COMPROBANTE_PLAN' && id != null) {
      void this.router.navigate(['/super/comprobantes'], { queryParams: { solicitud: id } });
    } else if (aviso.tipo === 'COMPROBANTE_PLAN_APROBADO' || aviso.tipo === 'COMPROBANTE_PLAN_RECHAZADO') {
      void this.router.navigate(['/admin/membresia']);
    } else if (aviso.tipo === 'PAGO_PENDIENTE' && id != null) {
      void this.router.navigate(['/admin/tiquetes'], { queryParams: { pago: id } });
    } else if (aviso.tipo === 'NOVEDAD_INCIDENTE' && id != null) {
      void this.router.navigate(['/admin/novedades', id]);
    }
  }

  marcarLeida(aviso: AvisoServidor): void {
    if (aviso.leida) return;
    this.noLeidas.update((total) => Math.max(0, total - 1));
    this.notificaciones.update((lista) => lista.map((item) => item.id === aviso.id ? { ...item, leida: true } : item));
    this.http.patch<AvisoServidor>(`${API_URL}/notificaciones/${aviso.id}/leida/`, {}).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => this.recargarNotificaciones.next(),
      error: () => this.errorNotificaciones.set(true),
    });
  }

  textoAviso(solicitud: SolicitudPlan): string {
    const cuando = fechaLarga(solicitud.venceEl);
    if (this.esSuper()) {
      return `El plan ${solicitud.planNombre} de ${solicitud.agencia} vence mañana, el ${cuando}.`;
    }
    return `Tu plan ${solicitud.planNombre} vence mañana, el ${cuando}.`;
  }

  destinoAviso(): string {
    return this.esSuper() ? '/super/comprobantes' : '/admin/membresia';
  }

  alEscribir(evento: Event): void {
    this.store.dispatch(buscar({ texto: (evento.target as HTMLInputElement).value }));
  }

  limpiar(): void {
    this.store.dispatch(buscar({ texto: '' }));
  }

  private actualizarModulo(url: string): void {
    const modulo = moduloDeUrl(url);
    this.esSuper.set(url.split(/[?#]/)[0].startsWith('/super'));
    this.store.dispatch(cambiarModulo({ modulo }));
    this.placeholder.set(modulo ? (BUSQUEDA_POR_MODULO[modulo] ?? null) : null);
  }
}
