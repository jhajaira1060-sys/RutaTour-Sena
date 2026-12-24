import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL, mediaUrl } from '../../../api';
import { TarjetaRegistro } from '../../../shared/tarjeta-registro/tarjeta-registro';
import { Destino, Hospedaje } from '../destinos.modelos';

/**
 * Ventana para asignar uno o más hoteles a un destino. Cada hotel se muestra en una tarjeta con su
 * foto; "Ver información" abre la página de detalle del hotel (HotelDetalle) en otra pestaña.
 */
@Component({
  selector: 'app-destino-hoteles',
  standalone: true,
  imports: [RouterLink, TarjetaRegistro],
  templateUrl: './destino-hoteles.html'
})
export class DestinoHoteles implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) destino!: Destino;
  @Input() hoteles: Hospedaje[] = [];
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  hotelesSeleccionados: number[] = [];
  guardando = false;
  error = '';

  private readonly api = API_URL;

  ngOnInit(): void {
    this.hotelesSeleccionados = this.hoteles
      .filter((hotel) => this.destinosDe(hotel).includes(this.destino.id))
      .map((hotel) => hotel.id);
  }

  /** Destinos actuales del hotel (destino_ids; si el backend no lo trae, destino_id). */
  private destinosDe(hotel: Hospedaje): number[] {
    if (Array.isArray(hotel.destino_ids)) {
      return hotel.destino_ids.map(Number);
    }
    return hotel.destino_id ? [Number(hotel.destino_id)] : [];
  }

  /** URL de la foto (Cloudinary la entrega absoluta). '' = la tarjeta muestra la imagen por defecto. */
  foto(hotel: Hospedaje): string {
    return mediaUrl(hotel.imagen);
  }

  /** Etiqueta de la tarjeta: "Asignado" si queda en este destino. */
  estadoHotel(hotel: Hospedaje): string | null {
    return this.hotelMarcado(hotel.id) ? 'Asignado' : null;
  }

  hotelMarcado(hotelId: number): boolean {
    return this.hotelesSeleccionados.includes(hotelId);
  }

  alternarHotel(hotelId: number, marcado: boolean): void {
    if (marcado) {
      this.hotelesSeleccionados = [...this.hotelesSeleccionados, hotelId];
      return;
    }
    this.hotelesSeleccionados = this.hotelesSeleccionados.filter((id) => id !== hotelId);
  }

  guardarHotelesDestino(): void {
    if (this.guardando) {
      return;
    }

    const destinoId = this.destino.id;
    // Solo los hoteles que cambian: se agrega o se quita ESTE destino y se conservan los demás.
    const cambios = this.hoteles
      .map((hotel) => {
        const actuales = this.destinosDe(hotel);
        const estaba = actuales.includes(destinoId);
        const queda = this.hotelesSeleccionados.includes(hotel.id);
        if (estaba === queda) {
          return null;
        }
        const destino_ids = queda ? [...actuales, destinoId] : actuales.filter((id) => id !== destinoId);
        return { hotel, destino_ids };
      })
      .filter((cambio): cambio is { hotel: Hospedaje; destino_ids: number[] } => cambio !== null);

    if (!cambios.length) {
      this.cerrar.emit();
      return;
    }

    this.guardando = true;
    forkJoin(
      cambios.map(({ hotel, destino_ids }) =>
        // PUT /hospedaje/<id>/ con destino_ids reemplaza la lista completa de destinos del hotel.
        this.http.put(`${this.api}/hospedaje/${hotel.id}/`, {
          nombre: hotel.nombre,
          destino_ids,
          direccion: hotel.direccion,
          telefono: hotel.telefono,
          descripcion: hotel.descripcion
        })
      )
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        this.error = err?.error?.message || 'No se pudieron asignar los hoteles.';
      }
    });
  }
}
