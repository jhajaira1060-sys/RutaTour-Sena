import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { formatearPrecio } from '../../../shared/formato';
import { AgenciaResumenSuper } from '../dashboard-super.service';

/** Tabla con los totales de cada agencia. La usan el inicio y el dashboard del superadministrador. */
@Component({
  selector: 'app-tabla-agencias',
  standalone: true,
  imports: [RouterLink, EstadoVacio],
  templateUrl: './tabla-agencias.html'
})
export class TablaAgencias {
  @Input() agencias: AgenciaResumenSuper[] = [];
  @Input() cargando = false;
  @Input() error = '';

  formatearPrecio = formatearPrecio;

  /** Suma de una columna para la fila de totales. */
  total(campo: 'buses' | 'conductores' | 'paquetes' | 'viajes_mes' | 'reservas' | 'ingresos_aprobados'): number {
    return this.agencias.reduce((suma, agencia) => suma + (Number(agencia[campo]) || 0), 0);
  }
}
