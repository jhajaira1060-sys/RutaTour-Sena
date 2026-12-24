import { Component, Input } from '@angular/core';

/** Encabezado de página: título, descripción y (opcional) el botón principal como contenido. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  templateUrl: './page-header.html'
})
export class PageHeader {
  @Input() titulo = '';
  @Input() descripcion = '';
}
