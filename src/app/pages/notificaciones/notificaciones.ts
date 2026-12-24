import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { PageHeader } from '../../shared/page-header/page-header';
import { formatearFecha } from '../../shared/formato';
import { NotificacionesService } from './notificaciones.service';
import { Notificacion, TIPO_NOVEDAD } from './notificaciones.modelos';

/** Centro de notificaciones del administrador (HU-W-46): historial del servidor y avisos nuevos. */
@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [PageHeader, EstadoVacio],
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.css'
})
export class Notificaciones implements OnInit {
  protected servicio = inject(NotificacionesService);
  private router = inject(Router);
  protected formatearFecha = formatearFecha;

  ngOnInit(): void {
    // Al entrar se refresca sin esperar al sondeo; si el layout aún no arrancó el servicio, lo arranca.
    this.servicio.iniciar();
    this.servicio.cargarHistorial(true);
  }

  /** Cada tipo abre la pantalla donde se resuelve. El resto solo queda leído. */
  protected abrir(n: Notificacion): void {
    this.servicio.marcarLeida(n);
    const id = n.referencia_id;
    if (n.tipo === TIPO_NOVEDAD && id !== null) {
      void this.router.navigate(['/admin/novedades', id]);
    } else if ((n.tipo === 'COMPROBANTE_PLAN_APROBADO' || n.tipo === 'COMPROBANTE_PLAN_RECHAZADO')) {
      void this.router.navigate(['/admin/membresia']);
    } else if (n.tipo === 'PAGO_PENDIENTE' && id !== null) {
      void this.router.navigate(['/admin/tiquetes'], { queryParams: { pago: id } });
    }
  }

  protected reintentar(): void {
    this.servicio.cargarHistorial();
  }
}
