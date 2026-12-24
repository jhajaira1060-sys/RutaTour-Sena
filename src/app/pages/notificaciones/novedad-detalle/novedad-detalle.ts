import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_URL } from '../../../api';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { PageHeader } from '../../../shared/page-header/page-header';
import { claseEstadoViaje, etiquetaEstadoViaje, formatearFecha } from '../../../shared/formato';

/** GET /novedad/<id>/ (solo la agencia de la novedad; 403 si es de otra). */
export interface NovedadDetalleApi {
  id: number;
  viaje_id: number | null;
  tipo: string;
  detalle: string;
  fecha: string;
  resuelta: boolean;
  paquete: string | null;
  placa: string | null;
  conductor: string | null;
}

/** GET /viaje/<id>/: el viaje asociado a la novedad. */
export interface ViajeDeNovedadApi {
  id: number;
  paquete: string;
  placa: string;
  fecha: string;
  hora: string;
  estado: string;
}

/** Vista a la que lleva una notificación de novedad (HU-W-46.2): la novedad con su viaje asociado. */
@Component({
  selector: 'app-novedad-detalle',
  standalone: true,
  imports: [PageHeader, EstadoVacio, RouterLink],
  templateUrl: './novedad-detalle.html'
})
export class NovedadDetalle implements OnInit {
  private http = inject(HttpClient);
  private ruta = inject(ActivatedRoute);

  protected novedad = signal<NovedadDetalleApi | null>(null);
  protected viaje = signal<ViajeDeNovedadApi | null>(null);
  protected cargando = signal(true);
  protected error = signal('');
  protected formatearFecha = formatearFecha;
  protected etiquetaEstadoViaje = etiquetaEstadoViaje;
  protected claseEstadoViaje = claseEstadoViaje;

  ngOnInit(): void {
    const id = Number(this.ruta.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.fallar('La novedad no existe.');
      return;
    }
    this.http.get<NovedadDetalleApi>(`${API_URL}/novedad/${id}/`).subscribe({
      next: (n) => {
        this.novedad.set(n);
        this.cargando.set(false);
        if (n.viaje_id) {
          this.cargarViaje(n.viaje_id);
        }
      },
      error: (e: HttpErrorResponse) =>
        this.fallar(
          e.status === 403
            ? 'Esta novedad es de otra agencia.'
            : e.status === 404
              ? 'La novedad no existe.'
              : 'No se pudo cargar la novedad. Inténtalo de nuevo.'
        )
    });
  }

  private cargarViaje(id: number): void {
    // Si el viaje no carga, la novedad se muestra igual con paquete, bus y conductor que ya trae.
    this.http.get<ViajeDeNovedadApi>(`${API_URL}/viaje/${id}/`).subscribe({
      next: (v) => this.viaje.set(v),
      error: () => undefined
    });
  }

  private fallar(mensaje: string): void {
    this.error.set(mensaje);
    this.cargando.set(false);
  }
}
