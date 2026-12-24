import { Component, Input } from '@angular/core';

/** Mensaje unificado de carga, error o lista vacía. Admite un botón (ej. "Reintentar") como contenido. */
@Component({
  selector: 'app-estado-vacio',
  standalone: true,
  templateUrl: './estado-vacio.html'
})
export class EstadoVacio {
  @Input() tipo: 'cargando' | 'error' | 'vacio' = 'vacio';
  @Input() mensaje = '';

  get texto(): string {
    if (this.mensaje) {
      return this.mensaje;
    }
    if (this.tipo === 'cargando') {
      return 'Cargando...';
    }
    return this.tipo === 'error' ? 'No fue posible cargar la información.' : 'No hay registros.';
  }
}
