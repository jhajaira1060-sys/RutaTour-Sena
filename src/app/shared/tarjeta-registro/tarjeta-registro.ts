import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Tarjeta de la cuadrícula: imagen, título, un dato breve y (si existe) el estado.
 * Si no hay imagen, o no carga, muestra un recurso de reemplazo (icono o iniciales).
 */
@Component({
  selector: 'app-tarjeta-registro',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './tarjeta-registro.html'
})
export class TarjetaRegistro implements OnChanges {
  @Input() titulo = '';
  /** Dato breve y relevante (precio, marca, ubicación...). */
  @Input() dato = '';
  @Input() imagen: string | null = null;
  @Input() estado: string | null = null;
  /** false = el estado se muestra en gris (inactivo, rechazado, etc.). */
  @Input() estadoOk = true;
  /** Icono de Material Symbols para el reemplazo de la imagen. */
  @Input() icono = 'image';
  /** Si se indica, el reemplazo muestra estas iniciales en lugar del icono (ej. conductores). */
  @Input() iniciales = '';
  /** Ruta de la página de detalle. */
  @Input() enlace: string | any[] | null = null;

  imagenFallida = false;

  get mostrarImagen(): boolean {
    return !!this.imagen && !this.imagenFallida;
  }

  ngOnChanges(cambios: SimpleChanges): void {
    if (cambios['imagen']) {
      this.imagenFallida = false;
    }
  }
}
